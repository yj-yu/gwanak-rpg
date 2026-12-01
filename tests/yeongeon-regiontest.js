const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const base = process.argv[2] + '?role=student&server=off&gfx=low&tut=0';
    const disabled = await browser.newPage();
    const disabledRequests = [];
    const isHeavy = url => /campus-yeongeon\.json|\/models\/yeongeon\//.test(url);
    disabled.on('request', req => { if (isHeavy(req.url())) disabledRequests.push(req.url()); });
    await disabled.goto(base, { waitUntil: 'commit', timeout: 120000 });
    await disabled.waitForFunction(() => window.__g?.P && window.Yeongeon?.off &&
      document.querySelector('#loading')?.hidden, null, { timeout: 300000 });
    assert.equal(await disabled.evaluate(() => !!window.Yeongeon.root || !!window.Yeongeon.portal), false);
    assert.deepEqual(disabledRequests, [], 'default Gwanak must not fetch Yeongeon map or models');
    await disabled.close();

    const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
    const mapRequests = [];
    const pageErrors = [];
    const heavyRequests = [];
    page.on('request', req => {
      if (req.url().includes('campus-yeongeon.json')) mapRequests.push(req.url());
      if (isHeavy(req.url())) heavyRequests.push(req.url());
    });
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(base + '&yeongeon=1', {
      waitUntil: 'commit', timeout: 120000
    });
    await page.waitForFunction(() =>
      window.__g?.P && window.Yeongeon?.portalPoint &&
      document.querySelector('#loading')?.hidden, null, { timeout: 300000 });

    await page.evaluate(() => {
      window.GameMenu?.hideTitle?.();
      window.GameMenu?.close?.();
      window.__g.closeCard();
      window.__g.setSpeed(0);
    });
    await page.waitForTimeout(500);
    assert.equal(mapRequests.length, 0, 'Yeongeon map must stay lazy until the kiosk is used');

    const portal = await page.evaluate(() => window.Yeongeon.portalPoint);
    await page.evaluate(({ x, z }) => {
      const g = window.__g;
      Object.assign(g.P, { x, z, mt: null, route: [], mtB: null, inside: null, contactActive: false });
      g.P.obj.visible = true;
      g.P.obj.position.set(x, g.standingHeight(x, z) + .05, z);
    }, { x: portal[0], z: portal[1] });
    await page.waitForTimeout(500);
    assert.deepEqual(heavyRequests, [], 'approaching the shuttle must not load region assets');
    const departure = await page.evaluate(() => [window.__g.P.x, window.__g.P.z]);
    await page.keyboard.press('e');
    await page.waitForFunction(() =>
      window.Yeongeon?.active && window.Yeongeon.stats.buildings > 20,
      null, { timeout: 180000 });

    const state = await page.evaluate(() => {
      const y = window.Yeongeon, g = window.__g;
      const b = y.records.find(v => v.dong === 'D') || y.records[0];
      return {
        stats: { ...y.stats },
        rootVisible: y.root?.visible,
        recordCount: y.records.length,
        sampleMesh: !!b?.mesh?.geometry?.attributes?.position?.count,
        collision: g.buildingAt(b.c[0], b.c[1])?.yeongeon === true,
        groundFinite: Number.isFinite(g.standingHeight(b.c[0], b.c[1])),
        daehanLandmark: !!(y.daehanModel || y.fallbackLandmark),
        sampleDong: b?.dong || null
      };
    });
    assert.equal(state.rootVisible, true);
    assert.ok(state.recordCount > 20);
    assert.equal(state.sampleMesh, true);
    assert.equal(state.collision, true);
    assert.equal(state.groundFinite, true);
    assert.equal(state.daehanLandmark, true);
    assert.equal(mapRequests.length, 1, 'map should load exactly once');

    await page.evaluate(() => {
      const y = window.Yeongeon, g = window.__g;
      const b = y.records.find(v => v.dong === 'D') || y.records[0];
      g.enterBuilding(b);
    });
    await page.waitForFunction(() =>
      window.__g.P.inside?.yeongeon && !document.querySelector('#card').hidden,
      null, { timeout: 15000 });
    await page.evaluate(() => window.__g.exitBuilding());
    await page.waitForFunction(() => !window.__g.P.inside, null, { timeout: 15000 });

    await page.evaluate(() => {
      const y = window.Yeongeon, g = window.__g;
      g.P.x = y.returnPoint[0];g.P.z = y.returnPoint[1];
      g.P.mt = null;g.P.route = [];
      g.P.obj.position.set(g.P.x, g.standingHeight(g.P.x,g.P.z)+.05,g.P.z);
    });
    await page.keyboard.press('e');
    await page.waitForFunction(() =>
      !window.Yeongeon.active && !window.Yeongeon.root && !window.Yeongeon.loaded,
      null, { timeout: 30000 });
    const returned = await page.evaluate(() => [window.__g.P.x, window.__g.P.z]);
    assert.ok(Math.hypot(returned[0]-departure[0],returned[1]-departure[1]) < 1,
      'return to the recorded Gwanak departure location');
    assert.equal(await page.evaluate(() => window.__g.B.some(b => b.yeongeon)), false);
    assert.deepEqual(pageErrors, [], 'no uncaught browser errors');
    console.log('Yeongeon region smoke test passed', JSON.stringify(state));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
