// node tests/run.js tests/wardrobe-late-encounter.cjs
// If combat has started by the time V can open the wardrobe, keep the battle usable.
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:900,height:600},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (/^\[wild\]/.test(m.text())) errors.push(m.text().slice(0,130)); });
    page.setDefaultTimeout(+process.env.TAP_TIMEOUT || 120000);
    let started=false, release;
    const hold=new Promise(resolve=>{release=resolve;});
    await page.route('**/koop/data/npc/templates.json*',async route=>{
      started=true;
      await hold;
      await route.fallback();
    });
    await page.goto(process.argv[2]+'?server=off&gfx=low&role=student&tut=0&wild=on',{waitUntil:'commit'});
    await page.waitForFunction(() => window.__rpg?.started && window.__wild && window.CampusAvatar &&
      document.getElementById('loading')?.hidden, null, {timeout:+process.env.BOOT_TIMEOUT||420000});
    for (let i=0; i<4 && await page.locator('#card').isVisible(); i++)
      await page.locator('#cacts button.pri').first().click();
    await page.waitForFunction(() => __wild.why[0]==='' && !__wild.why[2] && __g.speed===1 && !__wild.B);
    assert.equal(started,true);
    assert.equal(await page.evaluate(()=>CampusAvatar.status),'loading');
    await page.keyboard.press('v');
    await page.evaluate(() => {
      const P=__g.P, m=__wild.spawn('kick',{at:[P.x+2,P.z],shiny:false,lv:2});
      if(!m || !__wild.canEncounter(m,7)) throw Error('No reachable encounter');
      window.testMonster=m;
    });
    await page.waitForFunction(() => __wild.B?.m===testMonster);
    await page.locator('#wl-turn').waitFor();
    release();
    await page.waitForFunction(() => CampusAvatar.attached);
    await page.evaluate(() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const state=await page.evaluate(()=>({open:CampusAvatar.isOpen,active:__wild.B?.m===testMonster,
      visible:getComputedStyle(document.getElementById('wl-turn')).visibility,speed:__g.speed}));
    console.log('late wardrobe',JSON.stringify(state));
    if(process.argv[3] && process.argv[3]!=='.')
      await page.screenshot({path:path.join(process.argv[3],'late-encounter.png')});
    assert.deepEqual(state,{open:false,active:true,visible:'visible',speed:1});
    assert.deepEqual(errors,[]);
    console.log('PASS completing a wardrobe request does not cover the active battle');
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
