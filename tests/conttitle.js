// 시작 화면 '이어하기'를 사람이 하는 흐름으로(자동 시험 표시 끔) 확인한다.
// 1) 진행 → pagehide(아이폰 앱 전환) 때 이 기기에 저장되는지  2) 새로 고침 → 이어하기 → 같은 레벨
// 3) 다른 모드(함께하기) 칸에 넣어 둔 진행이 시작 화면에 보이고, 누르면 그 모드로 바꿔 바로 이어지는지
const {chromium}=require('playwright');const URL=process.argv[2]+'?server=off';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1000,height:650}});
await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const fails=[];const check=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(x?' '+JSON.stringify(x):''));if(!c)fails.push(n);};
const waitTitle=async()=>{for(let i=0;i<150;i++){await p.waitForTimeout(1000);if(await p.evaluate(()=>!!document.getElementById('gm-title')||!!(window.__rpg&&__rpg.started&&document.getElementById('loading').hidden)))return;}};
await p.goto(URL,{waitUntil:'commit'});await waitTitle();
await p.click('#gm-title [data-a=new]');await p.waitForTimeout(800);
await p.evaluate(()=>{RPG._.startRole('student');document.getElementById('card').hidden=true;RPG._.xp(400,'시험');});await p.waitForTimeout(1500);
const lv=await p.evaluate(()=>{localStorage.removeItem('gwanak.rpg.v2.auto');dispatchEvent(new Event('pagehide'));return __rpg.lv;});
const saved=await p.evaluate(()=>{const j=RPGSave.read('auto');return j&&j.character.level;});
check('pagehide 때 저장',saved===lv,{lv,saved});
await p.goto(URL,{waitUntil:'commit'});await waitTitle();
const btn=await p.evaluate(()=>{const b=document.querySelector('#gm-title [data-a=continue]');return b&&b.textContent;});
check('이어하기 단추',!!btn&&/Lv/.test(btn),btn);
await p.click('#gm-title [data-a=continue]');await p.waitForTimeout(2500);
const r=await p.evaluate(()=>({lv:__rpg.lv,started:__rpg.started}));
check('이어하기로 같은 레벨',r.started&&r.lv===lv,r);
// 함께하기 칸에 Lv 7 진행을 넣어 둔다
await p.evaluate(()=>{const j=RPGSave.collect();j.character.level=7;j.character.xp=0;j.savedAt=new Date(Date.now()+60000).toISOString();
  const M=JSON.parse(localStorage.getItem('gwmode.v1')||'{}');M.stash=M.stash||{};M.stash.multi={'gwanak.rpg.v2.auto':JSON.stringify(j)};localStorage.setItem('gwmode.v1',JSON.stringify(M));});
await p.goto(URL,{waitUntil:'commit'});await waitTitle();
const ob=await p.evaluate(()=>{const b=document.querySelector('#gm-title [data-a=other]');return b&&b.textContent;});
check('다른 모드 진행 단추',!!ob&&/함께하기/.test(ob)&&/7/.test(ob),ob);
if(ob){await p.click('#gm-title [data-a=other]');await p.waitForTimeout(3000);await waitTitle();await p.waitForTimeout(3000);
  const r2=await p.evaluate(()=>({lv:__rpg.lv,started:__rpg.started,mode:GwanakMode.mode,title:!!document.getElementById('gm-title')}));
  check('그 모드로 바꿔 바로 이어짐',r2.started&&r2.lv===7&&r2.mode==='multi'&&!r2.title,r2);}
check('페이지 오류 없음',!errs.length,errs.slice(0,3));
await b.close();process.exit(fails.length?1:0);})();
