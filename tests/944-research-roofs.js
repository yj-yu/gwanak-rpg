// node tests/run.js tests/944-research-roofs.js
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function run() {
  const args = process.env.CHROME_ANGLE ? ['--use-angle=' + process.env.CHROME_ANGLE] :
    ['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({args});
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] + '?server=off&gfx=low', {waitUntil:'commit'});
    await page.waitForFunction(() => window.__g?.P);
    await page.evaluate(() => Object.assign(__g.P, {x:850,z:-530}));
    await page.waitForFunction(() => __g.B.some(b => b.mesh?.userData.zoneSouth === '944'), null, {timeout:120000});
    const roof = await page.evaluate(() => {
      const b = __g.B.find(b => b.mesh?.userData.zoneSouth === '944');
      b.mesh.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0,-1,0);
      // Southwest solar roof, central garden and northeast plant roof in the aerial photograph.
      const heights = [[795.58,-506.55],[828.90,-541.23],[846.86,-580.81]].map(([x,z]) => {
        ray.set(new THREE.Vector3(x,b.top+20,z),down);
        return ray.intersectObject(b.mesh,false)[0]?.point.y;
      });
      return {floors:b.fl,heights};
    });
    console.log('944 research roofs', roof);
    const [southwest,garden,northeast] = roof.heights;
    assert.equal(roof.floors,10);
    assert(roof.heights.every(Number.isFinite), 'Both wings and the central podium have a roof');
    assert(Math.min(southwest,northeast) > garden + 20, 'Two separate towers rise above the central roof garden');
    assert(Math.abs(southwest-northeast) < 5, 'Both tower roofs reach the upper storeys');
  } finally {
    await browser.close();
  }
}
run().catch(e => {console.error(e); process.exitCode = 1;});
