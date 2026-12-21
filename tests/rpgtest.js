// 관악 RPG 자동 테스트: 역할 고르기, 역할별 핵심 행동, 명물, 아이템, 보스, 레벨업, 하루 정산, 휴대폰 화면
// 사용: node tests/run.js tests/rpgtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?server=off&rpg=1',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i)]);
const TAP=+(process.env.TAP_TIMEOUT||120000); // 소프트웨어 렌더링에선 탭 대기가 오래 걸린다
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const card=p=>p.evaluate(()=>document.getElementById('card').hidden?'':document.getElementById('cwho').innerText+' | '+document.getElementById('cbody').innerText.slice(0,160));
async function boot(b,opt){const ctx=await b.newContext(opt||{viewport:{width:1100,height:700}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text().slice(0,160));if(m.type()==='warning'&&/RPG/.test(m.text()))errs.push('warn: '+m.text().slice(0,160));});
  p.setDefaultTimeout(TAP);await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.RPG?._&&document.getElementById('loading').hidden,null,{timeout:300000});
  await p.locator('#roleGrid button[data-role=rider]').waitFor({state:'visible',timeout:TAP});p.errs=errs;return p;}
(async()=>{const b=await chromium.launch({args:ARGS});try{
// 1) 역할 고르기 화면
let p=await boot(b);
ok('첫 화면: 정문 검문(열린 신분 6개)',await p.evaluate(()=>document.querySelectorAll('#roleGrid button[data-role]').length===6),await card(p));
ok('HUD에 역할 줄',await p.evaluate(()=>!!document.getElementById('rpgRole')&&document.getElementById('rpgRole').textContent.length>0));
// 교수: 단과대 고르기 → 강의
await p.evaluate(()=>document.querySelector('#roleGrid button[data-role=prof]').click());
ok('교수: 단과대 목록',await p.evaluate(()=>document.querySelectorAll('#colGrid button').length>3));
// 선택과 동시에 시작하는지 본다. 다음 프레임에 첫 강의 준비 안내가 열릴 수 있다.
const prof=await p.evaluate(()=>{
  document.querySelector('#colGrid button').click();
  return {role:__rpg.role,tt:__g.P.tt.length,dept:__rpg.dept,office:__rpg.office&&__rpg.office.label,
    started:__rpg.started,hidden:document.getElementById('card').hidden};
});
ok('교수: 실제 학과 강좌를 맡음',prof.role==='prof'&&prof.tt>0,prof);
ok('교수: 단과대를 고르면 추가 확인 없이 시작',prof.started&&prof.hidden,prof);
const lect=await p.evaluate(()=>{const g=__g;// 담당 과목이 화요일에 있다는 보장이 없다. 다음 수업일의 실제 시간표를 쓴다.
  const days=g.P.tt.flatMap(c=>c.slots.map(s=>s.d===0?7:s.d)).filter(d=>Number.isInteger(d)&&d>=1&&d<=7);
  if(!days.length)return {err:'no scheduled slots'};
  const d=Math.min(...days);
  g.t=d*1440+7*60;g.simStep(1,true);const c=g.P.classes[0];if(!c)return {err:'no class',d,days};
  g.t=d*1440+Math.round(c.h*60)-5;g.simStep(1,true);g.enterBuilding(c.b);const verb=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('강의하기'));verb&&verb.click();
  const go=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('강의 진행'));go&&go.click();const styles=document.querySelectorAll('#styleGrid button');styles[0]&&styles[0].click();
  return {d,verb:!!verb,go:!!go,styles:styles.length,lect:__rpg.cnt.lect,eval:__rpg.s.eval,inside:!!g.P.inside,c:document.getElementById('cwho').innerText,cls:g.P.classes.map(c=>c.st)};});
ok('교수: 강의하기 → 강의 진행 방식 고르기',lect.verb&&lect.go&&lect.styles===4&&lect.lect===1&&lect.eval>0,lect);
await p.evaluate(()=>(__g.P.inside&&__g.exitBuilding()));
const office=await p.evaluate(()=>{const g=__g;g.t=Math.floor(g.t/1440)*1440+14*60;g.simStep(1,true);g.enterBuilding(__rpg.office);const b=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('제안서'));const p0=__rpg.s.prop;b&&b.click();return {btn:!!b,prop:__rpg.s.prop>p0};});
ok('교수: 연구실에서 제안서 쓰기',office.btn&&office.prop,office);
await p.evaluate(()=>(__g.P.inside&&__g.exitBuilding()));
// 레벨업 → 특성 고르기
// 기다리던 다른 안내보다 먼저 세지 않도록 실제 프레임에서 대기열을 처리한다.
const advanceTo=async kind=>p.waitForFunction(k=>{
  if(document.getElementById('card').hidden)return false;
  const perk=document.querySelector('#perkGrid button');
  if((k==='perk'&&perk)||(k==='day'&&document.getElementById('cwho').textContent.includes('하루 정산')))return true;
  if(perk)perk.click();else __g.closeCard();
  return false;
},kind,{timeout:TAP});
await p.evaluate(()=>{__g.closeCard();RPG._.xp(400);});
await advanceTo('perk');
ok('레벨업 카드에 특성 3개',await p.evaluate(()=>document.querySelectorAll('#perkGrid button').length===3),await card(p));
await p.evaluate(()=>{const b=document.querySelector('#perkGrid button');b&&b.click();});
ok('특성 획득',await p.evaluate(()=>__rpg.perks.size===1&&__rpg.lv>=2));
// 하루 정산
await p.evaluate(()=>{const g=__g;g.closeCard();g.t=(Math.floor(g.t/1440)+1)*1440+8*60;g.simStep(1,true);});await p.waitForTimeout(800);
await advanceTo('day');
const txt=await card(p);
ok('하루가 바뀌면 정산 카드',/하루 정산/.test(txt),txt);
await p.evaluate(()=>__g.closeCard());
ok('교수: 오류 없음',p.errs.length===0,p.errs.slice(0,3).join(' | '));
await p.screenshot({path:OUT+'/rpg_prof.png'});await p.context().close();

// 2) 교직원: 민원 창구
p=await boot(b);
await p.evaluate(()=>{RPG._.startRole('staff');__g.closeCard();});
await p.evaluate(()=>{const g=__g;g.t=10*60;g.simStep(1,true);g.enterBuilding(g.ADMIN);});
await p.locator('#cacts button').filter({hasText:/민원 창구 열기/}).first().click();
const desk=await p.evaluate(()=>{
  let n=0;
  for(;n<5;n++){
    const a=document.querySelector('#cacts button[data-key="승인"]');
    if(!a)break;
    a.click();
    const nx=[...document.querySelectorAll('#cacts button')].find(x=>/다음 민원인|창구 닫기/.test(x.textContent));
    if(nx)nx.click();
  }
  return {n,desk:__rpg.cnt.desk,ok:__rpg.cnt.deskOk,title:document.getElementById('cwho').textContent,buttons:[...document.querySelectorAll('#cacts button')].map(x=>x.textContent)};
});
ok('교직원: 민원 5건 심사',desk.n===5&&desk.desk===5,desk);
const tk=await p.evaluate(()=>{const g=__g;(g.P.inside&&g.exitBuilding());RPG._.addTicket();const q=g.P.quests.find(q=>q.kind==='fix'&&!q.done);g.enterBuilding(q.target);const f=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.startsWith('🔧'));f&&f.click();return {btn:!!f,fix:__rpg.cnt.fix};});
ok('교직원: 시설 고장 처리',tk.btn&&tk.fix===1,tk);
await p.evaluate(()=>(__g.P.inside&&__g.exitBuilding()));
const audit=await p.evaluate(()=>{const g=__g;g.t=(2)*1440+10*60;g.simStep(1,true);RPGX._.refreshBossQuests();g.P.st=100;g.enterBuilding(g.ADMIN);const f=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('보스전'));if(!f)return {err:'no boss btn'};f.click();
  for(let i=0;i<40;i++){g.P.st=100;const a=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.startsWith('공격'));if(!a)break;a.click();}
  return {won:RPGX._.W.boss.has('audit'),title:document.getElementById('cwho').innerText};});
ok('보스전: 종합 감사팀 격파',audit.won,audit);
const eq=await p.evaluate(()=>{const W=RPGX._.W;const before=RPGX._.stat('CHA');RPGX._.equip('audit_badge');return {before,after:RPGX._.stat('CHA')};});
ok('전리품 장착하면 능력치 상승',eq.after>eq.before,eq);
await p.evaluate(()=>(__g.P.inside&&__g.exitBuilding()));
ok('교직원: 오류 없음',p.errs.length===0,p.errs.slice(0,3).join(' | '));await p.context().close();

// 3) 등산객: 스탬프, 편의점, 멧돼지
p=await boot(b);
await p.evaluate(()=>{RPG._.startRole('hiker');__g.closeCard();});
const hk=await p.evaluate(()=>({n:RPG._.HIKE.length,at:[__g.P.x,__g.P.z],names:RPG._.HIKE.map(c=>c.name+' '+c.alt)}));
ok('등산객: 실제 지점 스탬프 7곳',hk.n===7,hk);
await p.evaluate(()=>{const c=RPG._.HIKE[0].c;__g.P.x=c[0]+3;__g.P.z=c[1]+3;});await p.waitForFunction(()=>__rpg.stamps.size>=1);
ok('등산객: 입구 스탬프',await p.evaluate(()=>__rpg.stamps.size>=1));
await p.evaluate(()=>{const c=RPG._.HIKE.find(c=>c.id==='top').c;__g.P.x=c[0]+2;__g.P.z=c[1]+2;});await p.waitForFunction(()=>__rpg.cnt.summit===1);
ok('등산객: 능선 최고점',await p.evaluate(()=>__rpg.cnt.summit===1),await p.evaluate(()=>RPG._.HIKE.find(c=>c.id==='top').alt+'m'));
const boar=await p.evaluate(()=>{const g=__g;g.closeCard();g.t=1440+10*60;g.simStep(1,true);const w=RPGX._.BOSSES.find(b=>b.id==='boar').where();g.P.x=w.c[0]+3;g.P.z=w.c[1]+3;g.P.st=100;g.interact();
  const t=document.getElementById('cwho').innerText;for(let i=0;i<40;i++){g.P.st=100;const a=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.startsWith('공격'));if(!a)break;a.click();}return {t,won:RPGX._.W.boss.has('boar')};});
ok('등산객: 멧돼지 보스전',/멧돼지/.test(boar.t)&&boar.won,boar);
ok('등산객: 오류 없음',p.errs.length===0,p.errs.slice(0,3).join(' | '));await p.screenshot({path:OUT+'/rpg_hiker.png'});await p.context().close();

// 4) 대학원생 + 학생: 실험, 명물, 상점, 사건 카드
p=await boot(b);
await p.evaluate(()=>{RPG._.startRole('grad');__g.closeCard();});
const gr=await p.evaluate(()=>{const g=__g;g.t=11*60;g.simStep(1,true);g.enterBuilding(__rpg.lab);const p0=__rpg.s.paper;const e=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('실험 돌리기'));e&&e.click();return {btn:!!e,exp:__rpg.cnt.exp,paper:[p0,__rpg.s.paper],mental:__rpg.s.mental};});
ok('대학원생: 연구실에서 실험',gr.btn&&gr.exp===1,gr);
await p.evaluate(()=>(__g.P.inside&&__g.exitBuilding()));
const ev=await p.evaluate(()=>{const e=RPG._.EVENTS.find(e=>e.id==='simple_fix');RPG._.runEvent(e);const c=document.querySelectorAll('#cacts button');c[0].click();return {title:document.getElementById('cwho').innerText,res:document.getElementById('cbody').innerText.includes('→')};});
ok('사건 카드: 고르면 결과',ev.res,ev);
await p.evaluate(()=>__g.closeCard());
await p.context().close();
p=await boot(b);
await p.locator('#roleGrid button[data-role=student]').click();
await p.evaluate(()=>{const g=__g;g.P.x=g.GATE[0]+60;g.P.z=g.GATE[1]+60;});await p.waitForTimeout(500);await p.evaluate(()=>{const g=__g;g.P.x=g.GATE[0]+4;g.P.z=g.GATE[1]+4;});
await p.waitForFunction(()=>RPGX._.W.dex.has('gate')||RPGX._.W.dex.has('t:gate'));
ok('명물(정문) 방문 기록',await p.evaluate(()=>RPGX._.W.dex.has('gate')||RPGX._.W.dex.has('t:gate')),await p.evaluate(()=>[...RPGX._.W.dex].join(',')));
ok('명물 기념품이 가방에',await p.evaluate(()=>RPGX._.W.bag.includes('sha_key')));
const shop=await p.evaluate(()=>{
  const g=__g;g.closeCard();g.P.pay=50000;g.enterBuilding(g.SU);
  const btn=document.querySelector('#cacts [data-key="🛒 생협 매점"]');
  if(!btn)return {err:'no shop'};
  btn.click();
  const item=document.querySelector('#cbody button[data-shb="americano"]');
  if(!item)return {err:'no coffee',title:document.getElementById('cwho').textContent};
  const price=Number(item.textContent.match(/([\d,]+)원/)?.[1].replaceAll(',',''));
  const count=()=>RPGX._.W.bag.filter(k=>k==='americano').length,before=count();
  item.click();
  return {pay:g.P.pay,price,added:count()-before};
});
ok('생협 매점: 표시 가격만큼 결제하고 아메리카노 한 개를 받는다',shop.price>0&&shop.pay===50000-shop.price&&shop.added===1,shop);
await p.evaluate(()=>{(__g.P.inside&&__g.exitBuilding());RPGX._.bagCard();});
ok('가방 카드: 능력치, 장비',await p.evaluate(()=>document.getElementById('cbody').innerText.includes('능력치')&&document.querySelectorAll('#bagGrid button').length>=2));
await p.screenshot({path:OUT+'/rpg_bag.png'});
const sw=await p.evaluate(()=>{const g=__g;g.closeCard();g.t=1440+10*60;g.simStep(1,true);RPGX._.refreshBossQuests();g.enterBuilding(g.LIB);const f=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('자리 전쟁'));return !!f;});
ok('중도 자리 전쟁 보스 버튼',sw);
await p.evaluate(()=>(__g.P.inside&&__g.exitBuilding()));
ok('학생, 대학원생: 오류 없음',p.errs.length===0,p.errs.slice(0,3).join(' | '));await p.context().close();

// 4.5) 이야기, 운세, 보물 (새내기 '사라진 치즈' 끝까지)
p=await boot(b);
await p.evaluate(()=>{RPG._.startRole('student');__g.closeCard();});
ok('운세가 정해짐',await p.evaluate(()=>!!__rpgs.fortune),await p.evaluate(()=>__rpgs.fortune&&__rpgs.fortune.g));
const story=await p.evaluate(async()=>{const g=__g,X=RPGX._story,S=X.S,log=[];
  for(let guard=0;guard<8&&S.story;guard++){const sp=X.curStep();g.closeCard();if(g.P.inside)g.exitBuilding();
    if(sp.talk){let n=g.npcs.find(n=>n.vis&&n.arch===sp.talk);if(!n){n=g.npcs.find(n=>n.arch===sp.talk);n.loc=null;n.vis=true;n.obj.visible=true;n.x=g.P.x+3;n.z=g.P.z;}g.P.x=n.x+2;g.P.z=n.z+1;g.openTalk(n);const bt=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.startsWith('📖'));log.push('talk:'+!!bt);bt&&bt.click();}
    else{const t=X.target(sp);if(!t){log.push('no target '+sp.title);break;}if(t.point){g.P.x=t.c[0]+2;g.P.z=t.c[1]+2;log.push('pt');}
      else{g.enterBuilding(t);const bt=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.startsWith('📖'));log.push('b:'+!!bt);if(bt)bt.click();}}
    // 장소 도착은 RPGX.frame에서 판정한다. 느린 기기에서도 판정 전에 다음 단계로 넘기지 않는다.
    for(let i=0;i<30&&sp===X.curStep();i++)await new Promise(requestAnimationFrame);
    if(sp===X.curStep()){log.push('stuck '+sp.title);break;}}
  g.closeCard();if(g.P.inside)g.exitBuilding();return {done:[...S.done],step:S.step,title:S.title,log,item:RPGX._.W.bag.includes('cheesefur')};});
ok('이야기: 사라진 치즈 완료 → 칭호, 장비',story.done.includes('cheese')&&story.title==='고양이 탐정'&&story.item,story);
const shiny=await p.evaluate(async()=>{const X=RPGX._story,S=X.S;X.spawnShiny(true);const s=S.shiny.slice();__g.P.x=s[0]+1;__g.P.z=s[1]+1;for(let i=0;i<30&&S.shiny;i++)await new Promise(requestAnimationFrame);return {found:S.found,left:!!S.shiny};});
ok('반짝이 보물 줍기',shiny.found===1&&!shiny.left,shiny);
ok('이야기, 보물: 오류 없음',p.errs.length===0,p.errs.slice(0,3).join(' | '));await p.screenshot({path:OUT+'/rpg_story.png'});await p.context().close();

// 5) 휴대폰
p=await boot(b,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
await p.screenshot({path:OUT+'/rpg_m_picker.png'});
const fit=await p.evaluate(()=>{const c=document.getElementById('card').getBoundingClientRect();return {w:c.width,l:c.left,r:c.right,scroll:document.documentElement.scrollWidth<=innerWidth};});
ok('휴대폰: 역할 카드가 화면 안',fit.l>=0&&fit.r<=390&&fit.scroll,fit);
await p.tap('#roleGrid button[data-role=hiker]',{timeout:TAP});
ok('휴대폰: 탭으로 등산객 선택',await p.evaluate(()=>__rpg.role==='hiker'&&__rpg.started));
ok('휴대폰: 산악회 확인 없이 바로 시작',await p.evaluate(()=>!document.querySelector('#jsub')&&!document.querySelector('#roleGrid')?.offsetWidth),await card(p));
for(let i=0;i<4&&await p.locator('#card').isVisible();i++){
  await p.locator('#cacts button.pri').first().tap({timeout:TAP});
}
ok('휴대폰: 이야기나 운세 안내가 있으면 탭으로 닫힘',await p.evaluate(()=>document.getElementById('card').hidden),await card(p));
// On touch screens the status line itself opens the role row. This also has
// to work on a first visit, when the secondary details panel is folded.
const toggle=p.locator('#hx-line');
await toggle.waitFor({state:'visible'});
await toggle.tap({timeout:TAP});
for(const [width,height] of [[390,844],[320,568],[844,390]]){
  if(width!==390)await p.setViewportSize({width,height});
  await p.waitForFunction(w=>innerWidth===w&&document.querySelector('#hud.hx-open'),width);
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(null)))));
  const role=await p.evaluate(()=>{
    const e=document.getElementById('rpgRole'), b=e.getBoundingClientRect();
    const key=document.getElementById('hx-line'), fold=document.querySelector('#hud .ui-fold')?.getBoundingClientRect();
    const overlap=r=>fold && r.width && r.right>fold.left+1 && r.left<fold.right-1 && r.bottom>fold.top+1 && r.top<fold.bottom-1;
    return {txt:e.textContent,expected:RPGX.rankName?.()||RPG._.ROLES.hiker.name,
      visible:b.height>0&&b.width>0&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+1,
      clear:![...key.querySelectorAll('.v,.ar')].some(el=>overlap(el.getBoundingClientRect()))};
  });
  ok('휴대폰 '+width+': 등산객 역할과 상태 줄 보임',role.visible&&role.clear&&role.txt.includes(role.expected),role);
  if(width===390)await p.screenshot({path:OUT+'/rpg_m_play.png'});
}
await toggle.tap({timeout:TAP});
ok('휴대폰: 상태판 다시 접기',await toggle.getAttribute('aria-expanded')==='false'&&await p.locator('#rpgRole').isHidden());
ok('휴대폰: 오류 없음',p.errs.length===0,p.errs.slice(0,3).join(' | '));
}catch(e){ok('테스트 진행 중 예외',false,String(e.stack||e).slice(0,500));}
await b.close();
for(const r of results)console.log(r.join('  '));console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} 통과`);
if(results.some(r=>r[0]==='FAIL'))process.exitCode=1;
})();
