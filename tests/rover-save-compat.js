// Run with node tests/run.js tests/rover-save-compat.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const context = await browser.newContext({ viewport: { width: 960, height: 720 } });
    let page = await context.newPage();
    const ready = () => page.waitForFunction(() =>
      window.RPG?._?.R.started && window.RPGSave?.ext.vehicles && window.Roads?.ready && document.querySelector('#loading')?.hidden,
      null, { timeout: 300000 });
    const url = process.argv[2] + '?rpg=1&server=off&role=student&gfx=low&tut=0';
    await page.goto(url, { waitUntil: 'commit', timeout: 120000 });
    await ready();
    // Build a pre-condition-field garage in an isolated browser profile.
    await page.evaluate(() => {
      const slot = RPGSave.collect();
      slot.ext.vehicles = { v: 1, sel: 'rover', own: {
        rover: { at: 100, km: 12.5, paid: 180000 },
        kei: { at: 90, km: 23, paid: 470000 }
      }};
      slot.progress.dex.buildings.push(9876);
      localStorage.setItem('gwanak.rpg.v2.1', JSON.stringify(slot));
    });
    assert.equal(await page.evaluate(() => RPGSave.load('1')), true);
    await page.evaluate(() => {
      const g = window.__g;
      window.GameMenu?.hideTitle?.();
      window.GameMenu?.close?.();
      g.closeCard();
      g.P.inside = null;
      g.P.x = g.GATE[0] + 10;
      g.P.z = g.GATE[1] + 15;
    });
    await page.keyboard.press('v');
    assert.equal(await page.evaluate(() => Vehicles.driving()), true);
    await page.keyboard.press('v');
    assert.equal(await page.evaluate(() => Vehicles.riding()), false);
    assert.equal(await page.evaluate(() => RPGSave.save('2', true)), true);
    await page.close();
    page = await context.newPage();
    await page.goto(url, { waitUntil: 'commit', timeout: 120000 });
    await ready();
    assert.equal(await page.evaluate(() => RPGSave.load('2')), true);
    const restored = await page.evaluate(() => {
      const slot = RPGSave.collect();
      const garage = slot.ext.vehicles;
      return { selected: garage.sel, roverKm: garage.own.rover.km, otherKm: garage.own.kei.km,
        explored: slot.progress.dex.buildings.includes(9876), onFoot: !Vehicles.driving() };
    });
    assert.deepEqual(restored, { selected: 'rover', roverKm: 12.5, otherKm: 23, explored: true, onFoot: true });
    console.log('PASS rover legacy garage, mount, dismount and reload');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
