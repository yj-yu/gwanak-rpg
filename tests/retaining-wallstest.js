// node tests/run.js tests/retaining-wallstest.js 출력폴더
// 142동 북서쪽 석축(retaining-walls.js, retaining-walls-build.js): 석축 띠가 길과 주차장 사이를 막고,
// 동쪽 진입로는 열려 있으며, 주차면 위 보행 높이가 평지 높이와 같은지 본다. 찍는 것 없음.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const URL = process.argv[2];
(async () => {
  const gl = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const b = await chromium.launch({ args: ['--use-gl=angle', ...gl] });
  try {
    const p = await b.newPage({ viewport: { width: 900, height: 640 } });
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(URL + '?server=off&gfx=low', { waitUntil: 'commit' });
    await p.waitForFunction(() => window.RetainingWalls && RetainingWalls.ready && window.Roads && Roads.ready && window.Forest?.ready, null, { timeout: 400000 });
    const r = await p.evaluate(() => {
      const line = (x0, z0, x1, z1) => { let s = ''; for (let t = 0; t <= 1.0001; t += 0.05) s += __g.buildingAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) ? '#' : '.'; return s; };
      // The seed trees can all be clear even while the camera adds
      // a second ring of trees in the marked bays and the entrance.
      let nearby = 0;
      const inLot = [], limit = 1024;
      for (const [i, m] of [__g.campusTrees.pine, __g.campusTrees.broad].entries()) {
        const matrices = new Float32Array(limit * 16), colors = new Float32Array(limit * 3);
        const count = Forest.fillNear(m.geometry, matrices, colors, 0, limit, 220, 587, i);
        for (let k = 0; k < count; k++) {
          const x = matrices[k * 16 + 12], z = matrices[k * 16 + 14];
          if (RetainingWalls.onDeck(x, z)) inLot.push([x, z]);
          nearby++;
        }
      }
      return {
        nearby, inLot,
        stats: RetainingWalls.stats, error: RetainingWalls.error || null,
        west: line(207, 594, 215, 594), north: line(219, 581, 219, 590), entrance: line(233, 574, 226, 588),
        deck: [[214, 593], [220, 591], [226, 594]].map(([x, z]) => Roads.surfaceH(x, z) - (RetainingWalls.SITES[0].lv(x) + .03)),
        lift: RetainingWalls.SITES[0].lv(214) - Roads.surfaceH(209, 592),
        open: [...RetainingWalls.SITES[0].open]
      };
    });
    console.log('retaining-walls', JSON.stringify(r));
    assert.equal(r.error, null);
    assert.equal(r.stats.sites, 1);
    assert.ok(r.nearby > 0, 'The approach still has woodland trees');
    assert.deepEqual(r.inLot, [], 'No infill on the paved deck');
    assert.ok(r.stats.maxH > 1.0 && r.stats.maxH < 3.2, 'The wall stands clearly above the road at the junction');
    assert.ok(r.west.includes('#') && r.north.includes('#'), 'The wall blocks walking from the road');
    assert.ok(!r.entrance.includes('#'), 'The east driveway stays open');
    assert.ok(r.open.length >= 1, 'At least the last segment opens onto the driveway');
    for (const d of r.deck) assert.ok(Math.abs(d) < 0.02, 'Walking height on the parking deck follows the deck plane: ' + d);
    assert.ok(r.lift > 0.8, 'The road passes below the deck at the junction');
    assert.deepEqual(errs, []);
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
