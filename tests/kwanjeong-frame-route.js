// node tests/run.js tests/kwanjeong-frame-route.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 360 } });
    await page.goto(process.argv[2] + '?role=student&server=off&gfx=low&tut=0', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__rpg?.started && window.SpecialNPC?.D && document.querySelector('#loading')?.hidden,
      null, { timeout: 300000 });
    const route = await page.evaluate(() => {
      const g = __g;
      GameMenu.hideTitle?.();
      GameMenu.close();
      g.closeCard();
      g.setSpeed(1);
      g.t = Math.floor(g.t / 1440) * 1440 + 720;
      const [x, z] = SpecialNPC.place('b:62-1').c;
      // Pick a straight, unobstructed 10 m walk from the library door.
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8;
        const dx = Math.cos(angle), dz = Math.sin(angle);
        const clear = Array.from({ length: 21 }, (_, k) => k / 2).every(d =>
          g.walkable(x + d * dx, z + d * dz) && !g.buildingAt(x + d * dx, z + d * dz));
        if (clear) return { x, z, dx, dz };
      }
      throw Error('No clear route at building 62-1');
    });
    console.log('route', route);
    for (let run = 0; run <= 3; run++) {
      await page.evaluate(({ x, z, dx, dz }) => {
        const g = __g;
        Object.assign(g.P, { x, z, mt: null, route: [], mtB: null });
        g.faceTrail(dx, dz);
      }, route);
      await page.waitForFunction(() => ['seopyeong', 'shasoon', 'seopyeong_handsome'].every(id => SpecialNPC.RT[id]?.obj.visible));
      const times = await page.evaluate(async ({ x, z, dx, dz }) => {
        const g = __g, frames = [];
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
        let prev = await frame();
        const start = prev;
        // Use the normal player walking loop and end at the same destination each pass.
        g.P.mt = [x + dx * 10, z + dz * 10];
        while (g.P.mt) {
          const now = await frame();
          frames.push(now - prev);
          prev = now;
          if (now - start > 180000) throw Error('Walk timed out at ' + [g.P.x, g.P.z]);
        }
        if (Math.hypot(g.P.x - x - dx * 10, g.P.z - z - dz * 10) > 1.5) throw Error('Walk ended early');
        return frames;
      }, route);
      assert.ok(times.length > 0);
      const sorted = [...times].sort((a, b) => a - b);
      const q = p => +sorted[Math.ceil(sorted.length * p) - 1].toFixed(1);
      console.log(run ? 'run ' + run : 'warm-up', { frames: times.length, medianMs: q(.5),
        p95Ms: q(.95), maxMs: q(1), over50Ms: times.filter(t => t > 50).length });
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
