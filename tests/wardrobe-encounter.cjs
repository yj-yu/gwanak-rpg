// node tests/run.js tests/wardrobe-encounter.cjs
// Spawn a controlled nearby monster. Entry into combat must be automatic
// only after the wardrobe closes. Keep the game at normal speed throughout.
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
    await page.goto(process.argv[2]+'?server=off&gfx=low&role=student&tut=0&wild=on',{waitUntil:'commit'});
    await page.waitForFunction(() => window.__rpg?.started && window.__wild && window.CampusAvatar?.attached &&
      document.getElementById('loading')?.hidden, null, {timeout:+process.env.BOOT_TIMEOUT||420000});
    for (let i=0; i<4 && await page.locator('#card').isVisible(); i++)
      await page.locator('#cacts button.pri').first().click();
    await page.waitForFunction(() => __wild.why[0]==='' && !__wild.why[2] && __g.speed===1 && !__wild.B);
    await page.keyboard.press('v');
    await page.waitForFunction(() => CampusAvatar.isOpen && document.querySelector('.aw-look'));
    const start=await page.evaluate(() => {
      const P=__g.P, m=__wild.spawn('kick',{at:[P.x+2,P.z],shiny:false,lv:2});
      if(!m || !__wild.canEncounter(m,7)) throw Error('No reachable encounter');
      window.testMonster=m; window.firstFrame=__g.renderer.info.render.frame;
      return {reason:__wild.why[0],speed:__g.speed,version:!!window.Custom};
    });
    // Wait for multiple ordinary world updates, including the 600ms encounter delay.
    await page.waitForFunction(() => __wild.B || performance.now()-testMonster.born>1000 &&
      __g.renderer.info.render.frame>=firstFrame+3);
    const during=await page.evaluate(() => ({open:CampusAvatar.isOpen,state:testMonster.st,
      why:__wild.why[0],battle:!!__wild.B,speed:__g.speed,can:__wild.canEncounter(testMonster,7)}));
    console.log('Nearby monster',JSON.stringify({start,during}));
    if(process.argv[3] && process.argv[3]!=='.')
      await page.screenshot({path:path.join(process.argv[3],'encounter.png')});
    assert.equal(start.speed,1);
    assert.ok(await page.locator('#avatar-wardrobe .aw-look').first().isVisible(),'wardrobe is still visible');
    assert.deepEqual(during,{open:true,state:'idle',why:'custom',battle:false,speed:1,can:true});
    await page.keyboard.press('v');
    await page.waitForFunction(() => !CampusAvatar.isOpen && __wild.B?.m===testMonster);
    assert.ok(await page.locator('#wl-turn').isVisible(),'battle UI appears after closing the wardrobe');
    assert.deepEqual(errors,[]);
    console.log('PASS same monster waits for wardrobe close and starts combat');
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
