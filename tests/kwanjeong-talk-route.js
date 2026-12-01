// node tests/run.js tests/kwanjeong-talk-route.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
    page.setDefaultTimeout(180000);
    await page.goto(process.argv[2] + '?role=student&server=off&gfx=low&tut=0', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__rpg?.started && window.SpecialNPC?.D && document.querySelector('#loading')?.hidden);
    await page.evaluate(() => {
      GameMenu.hideTitle?.();
      GameMenu.close();
      __g.closeCard();
      __g.t = Math.floor(__g.t / 1440) * 1440 + 720;
    });
    console.log('Student spawn', await page.evaluate(() => [__g.P.x, __g.P.z]));
    await page.keyboard.press('m');
    await page.locator('#ui-search').fill('62-1');
    await page.locator('#ui-results button').first().click();
    const cameraLayers = await page.evaluate(() => __g.camera.layers.mask);
    if (process.env.LOW_GPU_TRANSIT) await page.evaluate(() => { __g.camera.layers.mask = 0; });
    await page.locator('#ui-go').click();
    // The map uses the ordinary pedestrian route to the selected entrance.
    await page.waitForFunction(() => {
      const [x, z] = SpecialNPC.place('b:62-1').c;
      return Math.hypot(__g.P.x - x, __g.P.z - z) < 12;
    }, null, { timeout: 900000 });
    if (process.env.LOW_GPU_TRANSIT) await page.evaluate(mask => { __g.camera.layers.mask = mask; }, cameraLayers);
    console.log('Reached building 62-1');
    await page.waitForFunction(() => SpecialNPC.RT.seopyeong?.obj.visible);
    if (await page.evaluate(() => !!__g.P.inside)) await page.evaluate(() => __g.exitBuilding());
    const ids = ['seopyeong', 'shasoon', 'seopyeong_handsome'];
    for (const id of ids) {
      const { name, title } = await page.evaluate(id => {
        const npc = SpecialNPC.D.npcs.find(n => n.id === id);
        const [x, z] = SpecialNPC.RT[id].c;
        // Approach from the library side, clear of the adjacent parking spaces.
        __g.walkTo(x, z + 2.5, null);
        return { name: npc.name.n, title: npc.emoji + ' ' + npc.name.n };
      }, id);
      await page.waitForFunction(id => {
        const [x, z] = SpecialNPC.RT[id].c;
        return Math.hypot(__g.P.x - x, __g.P.z - (z + 2.5)) < 1.5 && !__g.P.mt;
      }, id);
      const hint = page.locator('#hint');
      await hint.waitFor({ state: 'visible' });
      await page.waitForFunction(name => document.querySelector('#hint').textContent.includes('⭐ ' + name + ':'), name);
      const overlap = await page.evaluate(ids => ids.filter(id => {
        const [x, z] = SpecialNPC.RT[id].c;
        return Math.hypot(__g.P.x - x, __g.P.z - z) < 6;
      }).length, ids);
      await page.keyboard.press('e');
      await page.locator('#card').waitFor({ state: 'visible' });
      const heading = await page.locator('#cwho').evaluate(el => el.firstChild.textContent.trim());
      assert.equal(heading, title);
      assert.deepEqual(await page.evaluate(ids => ids.filter(id => SpecialNPC.S.m[id]?.met), ids),
        ids.slice(0, ids.indexOf(id) + 1));
      assert.ok(overlap >= 2, 'Expected another NPC in interaction range');
      console.log('PASS', name, 'nearby trio members:', overlap);
      await page.evaluate(() => __g.closeCard());
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
