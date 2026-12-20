// node tests/run.js tests/legend-filters.cjs
// Use the shipped compendium, both language dictionaries, and the real story packs.
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = new URL('/journal-fixture.html',process.argv[2]).href;
async function check(browser,lang) {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.route('**/journal-fixture.html*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<style>*{box-sizing:border-box}[hidden]{display:none!important}body{font:15px sans-serif}</style>'+
    '<script src="i18n.js"></script><body><div id="lg-btn"></div><script src="legends.js"></script></body>'}));
  await page.addInitScript(()=>localStorage.setItem('gwanak-legends-v1',JSON.stringify({v:1,seed:3,
    done:{acad_defense_eve:{t:1,day:2}},step:{golf:999},flags:{old:true}})));
  await page.goto(base+'?lang='+lang);
  await page.evaluate(()=>{
    RPG.init({P:{x:0,z:0,quests:[]},dayIdx:()=>2,hourOf:()=>12,hAt:()=>0});
    Legends.load();
  });
  await page.waitForFunction(()=>Legends.loaded);
  await page.keyboard.press('l');
  const q=page.locator('#lg-q'), cat=page.locator('#lg-filt select[data-filter=cat]'),pack=page.locator('#lg-filt select[data-filter=pack]');
  const title=lang==='en'?'The Night Before the Defense':'디펜스 전날 밤';
  const record=await page.evaluate(()=>{const story=Legends.L.legends.find(l=>l.id==='acad_defense_eve');return {
    count:Legends.L.legends.length,pack:story._pack,cat:story.cat,nPacks:Legends.packs.length,
    sources:Legends.L.legends.filter(l=>l.src).map(l=>I18N.t(l.src)),
    hints:Legends.L.eggs.filter(e=>e.hint).map(e=>I18N.t(e.hint))
  }});
  assert(record.count>=200&&record.sources.length>150&&record.hints.length>100);
  if(lang==='en')assert(![...record.sources,...record.hints].some(v=>/[가-힣]/.test(v)));
  await q.fill(title);
  const first=page.locator('#lg-body .it');
  assert.equal(await first.count(),1);
  await page.waitForFunction(s=>document.querySelector('#lg-body .it')?.innerText.includes(s),title);
  const contents=await first.innerText();
  assert(contents.includes(lang==='en'?'Source:':'근거:'));
  if(lang==='en')assert(!/[가-힣]/.test(contents));
  const gap=await page.evaluate(()=>{
    const panel=document.querySelector('#lg-pp .box'),input=document.getElementById('lg-q');
    const item=document.querySelector('#lg-body .it');
    return {offset:Math.round(item.getBoundingClientRect().top-input.getBoundingClientRect().bottom),
      visible:Math.round(panel.getBoundingClientRect().bottom-item.getBoundingClientRect().top)};
  });
  console.log(lang,gap);
  assert(gap.offset<120&&gap.visible>=90,'a search result must be readable without scrolling past the filters');
  assert(await cat.isVisible()&&await pack.isVisible());
  assert.equal(await pack.locator('option').count(),record.nPacks+1);
  assert.equal(await page.locator('#lg-filt .chips:visible').count(),0);
  await pack.selectOption(record.pack);await cat.selectOption(record.cat);
  assert.equal(await first.count(),1);
  await pack.selectOption('p01');assert.equal(await first.count(),0);
  await pack.selectOption(record.pack);assert.equal(await first.count(),1);
  for(const [w,h] of [[320,568],[390,844],[844,390],[960,720]]) {
    await page.setViewportSize({width:w,height:h});
    assert(await page.evaluate(()=>[...document.querySelectorAll('#lg-pp .box,#lg-filt,#lg-body .it')].every(n=>n.scrollWidth<=n.clientWidth+1)));
    assert.equal(await pack.inputValue(),record.pack);
    assert.equal(await q.inputValue(),title);
  }
  assert(!(await cat.isVisible())&&!(await pack.isVisible()));
  assert.equal(await page.locator('#lg-filt .chips [data-cat].on').getAttribute('data-cat'),record.cat);
  assert.equal(await page.locator('#lg-filt .chips [data-pack].on').getAttribute('data-pack'),record.pack);
  await page.locator('#lg-filt .chips [data-pack=all]').click();
  await page.locator('#lg-filt .chips [data-cat=all]').click();
  await page.setViewportSize({width:390,height:844});
  assert.equal(await pack.inputValue(),'all');assert.equal(await cat.inputValue(),'all');
  await q.fill('');await page.locator('#lg-pp [data-tab=egg]').tap();
  assert.equal(await cat.count(),0);assert(await pack.isVisible());
  await page.locator('#lg-pp [data-tab=legend]').tap();assert(await cat.isVisible());
  await page.locator('#lg-pp .x').tap();
  assert(!(await q.isVisible()));
  assert(await page.evaluate(()=>Legends.S.step.golf===999&&Legends.S.flags.old&&Legends.S.done.acad_defense_eve.day===2));
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
 const browser=await chromium.launch({args:['--disable-gpu','--disable-dev-shm-usage']});
 try{for(const lang of ['ko','en'])await check(browser,lang);}finally{await browser.close();}
 console.log('PASS compendium language, filter selection, rotation, hidden story guard and exit');
})().catch(e=>{console.error(e);process.exitCode=1;});
