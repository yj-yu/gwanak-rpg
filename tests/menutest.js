// 게임 메뉴 자동 테스트: 시작 화면(?title=1), 일시정지(Esc), 게임 메뉴 탭 전부, 가방 장착, 저장, 불러오기, 휴대폰
// 실행: node tests/menutest.js <URL> <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,i]);
const route=process.env.GAME_ROOT?require(process.env.SERVE_JS):null;
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1200,height:760}});if(route)await route(ctx,process.env.GAME_ROOT);const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.goto(URL+(URL.includes('?')?'&':'?')+'title=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__g&&window.GameMenu,null,{timeout:240000});
const titled=await (async()=>{const t0=Date.now();while(Date.now()-t0<60000){if(await p.evaluate(()=>!!document.getElementById('gm-title')))return true;await p.waitForTimeout(300);}return false;})();
ok('시작 화면',titled);await p.waitForTimeout(800);await p.screenshot({path:OUT+'/menu_title.png'});
ok('시작 화면에서 게임 멈춤',await p.evaluate(()=>__g.speed===0));
await p.click('#gm-title [data-a=new]');await p.waitForTimeout(400);
ok('새로 시작 → 역할 고르기 카드',await p.evaluate(()=>!document.getElementById('gm-title')&&!document.getElementById('card').hidden),await p.evaluate(()=>document.getElementById('cwho').innerText));
// 첫 역할 고르기(새내기)
await p.evaluate(()=>{const b=[...document.querySelectorAll('#cacts button,#cbody button')].find(x=>/새내기/.test(x.textContent));b&&b.click();});await p.waitForTimeout(600);
// 신분을 고르면 '신분증 발급' 확인 카드가 한 번 더 뜬다(rpg-ids.js issue). 확인 단추를 눌러 들어간다(BUG-015)
await p.evaluate(()=>{const b=[...document.querySelectorAll('#cacts button')].find(x=>/이 신분으로 들어간다/.test(x.textContent));b&&b.click();});await p.waitForTimeout(600);
await p.evaluate(()=>{for(let i=0;i<3;i++){if(document.getElementById('card').hidden)break;__g.closeCard();}});
ok('역할 시작됨',await p.evaluate(()=>!!(window.RPG&&RPG._&&RPG._.R.started!==false)));
// 일시정지
// 역할을 시작하면 줄 서 있던 안내 카드(RPG R.queue)가 카드가 닫힐 때마다 하나씩 뜬다. 다 넘긴 뒤 Esc를 눌러야 카드 닫기가 아니라 일시정지가 된다
for(let i=0;i<30;i++){const st=await p.evaluate(()=>{const c=document.getElementById('card');if(!c.hidden){__g.closeCard();return 1;}const q=window.RPG&&RPG._&&RPG._.R.queue;return q&&q.length?1:0;});if(!st)break;await p.waitForTimeout(500);}
await p.waitForTimeout(800);await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.keyboard.press('Escape');
// 느린 환경(초당 2프레임쯤)에선 300ms 안에 일시정지 창이 안 뜰 수 있어 3초까지 기다린다
await p.waitForFunction(()=>!!document.getElementById('gm-pause')&&__g.speed===0,null,{timeout:3000}).catch(()=>{});
ok('Esc로 일시정지',await p.evaluate(()=>!!document.getElementById('gm-pause')&&__g.speed===0),JSON.stringify(await p.evaluate(()=>({pause:!!document.getElementById('gm-pause'),speed:__g.speed,card:!document.getElementById('card').hidden,side:!document.getElementById('side').hidden}))));await p.screenshot({path:OUT+'/menu_pause.png'});
await p.keyboard.press('Escape');await p.waitForTimeout(200);ok('Esc로 계속하기',await p.evaluate(()=>!document.getElementById('gm-pause')&&__g.speed>0));
// 게임 메뉴 탭
await p.keyboard.press('Tab');await p.waitForTimeout(300);ok('Tab으로 게임 메뉴',await p.evaluate(()=>GameMenu.isOpen));
for(const t of ['char','bag','skills','quests','ach','party','craft','save','lobby']){await p.evaluate(t=>GameMenu.open(t),t);await p.waitForTimeout(150);
  const r=await p.evaluate(()=>({h:document.getElementById('gm-h').innerText,n:document.getElementById('gm-body').innerText.length,err:/그리지 못했어요/.test(document.getElementById('gm-body').innerText)}));
  ok('탭 '+t,r.n>10&&!r.err,r.h+' '+r.n+'자');await p.screenshot({path:OUT+'/menu_'+t+'.png'});}
// 가방: 아이템 하나 주고 장착
const eq=await p.evaluate(()=>{const x=RPGX._;if(!x||!x.give)return 'no give';x.give('glasses',true);GameMenu.open('bag');const b=[...document.querySelectorAll('#gm-body .gm-item')].find(e=>/블루라이트/.test(e.innerText));if(!b)return 'no item';b.click();return x.W.eq.head||'none';});
ok('가방에서 장착',eq==='glasses',eq);
// 저장 → 값 바꾸기 → 불러오기
const sv=await p.evaluate(async()=>{GameMenu.open('save');const btns=[...document.querySelectorAll('#gm-body .gm-save')];const s1=btns[1];const b=[...s1.querySelectorAll('button')].find(x=>/저장|덮어쓰기/.test(x.textContent));b.click();await new Promise(r=>setTimeout(r,300));
  const pay=__g.P.pay;__g.P.pay=1;GameMenu.open('save');const s1b=document.querySelectorAll('#gm-body .gm-save')[1];const l=[...s1b.querySelectorAll('button')].find(x=>/불러오기/.test(x.textContent));if(!l)return {err:'no load btn',txt:s1b.innerText};l.click();await new Promise(r=>setTimeout(r,1500));return {pay,now:__g.P.pay,txt:s1b.innerText};});
ok('1번 슬롯 저장, 불러오기',sv.now===sv.pay,JSON.stringify(sv));
await p.keyboard.press('Escape');
// I/K/Q 키
for(const [k,t] of [['i','bag'],['k','skills'],['q','quests']]){await p.evaluate(()=>{GameMenu.close();try{RPG._.R.queue.length=0;}catch(_){}document.getElementById('card').hidden=true;});await p.waitForTimeout(300);await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.keyboard.press(k);await p.waitForTimeout(200);{const r=await p.evaluate(t=>({ok:GameMenu.isOpen&&GameMenu.tab===t,why:[...document.body.children].filter(el=>{if(el.hidden||el.tagName==='SCRIPT'||el.tagName==='CANVAS')return false;const cs=getComputedStyle(el);if(cs.position!=='fixed'||cs.display==='none')return false;const q=el.getBoundingClientRect();return q.width*q.height>innerWidth*innerHeight*0.3;}).map(e=>e.id||e.className).join(','),card:!document.getElementById('card').hidden,act:document.activeElement&&document.activeElement.tagName}),t);ok(k.toUpperCase()+' 키 → '+t,r.ok,r.ok?'':JSON.stringify(r));}}
await p.evaluate(()=>GameMenu.close());
// 휴대폰
const m=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});if(route)await route(m,process.env.GAME_ROOT);const mp=await m.newPage();mp.on('pageerror',e=>errs.push('mobile: '+e.message));
await mp.goto(URL+(URL.includes('?')?'&':'?')+'title=1',{waitUntil:'domcontentloaded'});await mp.waitForFunction(()=>window.__g&&window.GameMenu,null,{timeout:240000});
await mp.waitForFunction(()=>!!document.getElementById('gm-title'),null,{timeout:60000}).catch(()=>{});await mp.waitForTimeout(600);await mp.screenshot({path:OUT+'/menu_m_title.png'});
await mp.evaluate(()=>{GameMenu.hideTitle();for(let i=0;i<3;i++)if(!document.getElementById('card').hidden)__g.closeCard();});
await mp.evaluate(()=>GameMenu.open('char'));await mp.waitForTimeout(300);await mp.screenshot({path:OUT+'/menu_m_char.png'});
const sc=await mp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);ok('휴대폰 메뉴 가로 넘침 없음',sc);
await mp.evaluate(()=>GameMenu.open('bag'));await mp.waitForTimeout(200);await mp.screenshot({path:OUT+'/menu_m_bag.png'});
await mp.evaluate(()=>GameMenu.close());ok('휴대폰 가방 버튼',await mp.evaluate(()=>{const b=document.getElementById('gm-qbtn');return !!b&&b.getBoundingClientRect().width>0;}));
ok('오류 없음',errs.length===0,errs.slice(0,4).join(' | '));
}catch(e){results.push(['FAIL','테스트 중단',String(e.message).split('\n').slice(0,4).join(' / ')]);}
for(const r of results)console.log(r.join('  '));console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} 통과`);await b.close();})();
