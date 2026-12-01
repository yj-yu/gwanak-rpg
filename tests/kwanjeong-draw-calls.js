// node tests/run.js tests/kwanjeong-draw-calls.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 360 } });
    await page.goto(process.argv[2] + '?role=student&server=off&gfx=low&tut=0', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__rpg?.started && window.SpecialNPC?.D && document.querySelector('#loading')?.hidden,
      null, { timeout: 300000 });
    await page.evaluate(() => {
      GameMenu.hideTitle?.();
      GameMenu.close();
      __g.closeCard();
      __g.setSpeed(1);
      __g.t = Math.floor(__g.t / 1440) * 1440 + 720;
      const [x, z] = SpecialNPC.place('b:62-1').c;
      Object.assign(__g.P, { x, z, mt: null, route: [] });
    });
    const ids = ['seopyeong', 'shasoon', 'seopyeong_handsome'];
    await page.waitForFunction(ids => ids.every(id => {
      const npc = SpecialNPC.RT[id];
      return npc?.obj.visible && !npc.simple;
    }), ids, { timeout: 120000 });
    const rows = await page.evaluate(ids => {
      const { scene, renderer, camera } = __g;
      const roots = ids.map(id => SpecialNPC.RT[id].obj);
      const center = new THREE.Vector3();
      for (const root of roots) center.add(root.getWorldPosition(new THREE.Vector3()));
      center.divideScalar(roots.length);
      center.y += 1.5;
      const view = camera.clone();
      view.position.copy(center).add(new THREE.Vector3(0, 5, 16));
      view.lookAt(center);
      function draw() {
        renderer.render(scene, view);
        return renderer.info.render.calls;
      }
      // Synchronous paired draws: no game tick, camera move or NPC update between them.
      draw();
      const rows = [];
      try {
        for (let i = 0; i < 3; i++) {
          const shown = draw();
          for (const root of roots) root.visible = false;
          const hidden = draw();
          for (const root of roots) root.visible = true;
          rows.push({ shown, hidden, difference: shown - hidden, restored: draw() });
        }
      } finally {
        for (const root of roots) root.visible = true;
      }
      return rows;
    }, ids);
    console.table(rows);
    for (const row of rows) {
      assert.equal(row.shown, row.restored, 'Full scene changed across the paired renders');
      assert.ok(row.difference > 0, 'Expected the three NPCs to contribute draw calls');
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
