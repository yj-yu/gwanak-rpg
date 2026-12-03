// node tests/run.js tests/138-north-front.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const args = process.env.CHROME_ANGLE ? ['--use-angle=' + process.env.CHROME_ANGLE] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] + '?server=off&gfx=low', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__g?.P && __g.BYDONG?.has('138'));
    await page.evaluate(() => {
      const [x,z] = __g.BYDONG.get('138').c;
      Object.assign(__g.P, {x,z});
    });
    await page.waitForFunction(() => window.B138?.ready, null, { timeout: 120000 });
    const result = await page.evaluate(() => {
      const building = __g.BYDONG.get('138');
      const [west, east] = building.p;
      const side = new THREE.Vector2(east[0] - west[0], east[1] - west[1]).normalize();
      const outward = new THREE.Vector3(side.y, 0, -side.x);
      const middle = new THREE.Vector3((west[0] + east[0]) * .5, 0, (west[1] + east[1]) * .5);
      const ray = new THREE.Raycaster();
      const mesh = B138.mesh;
      mesh.updateMatrixWorld(true);
      function projection(offset, height) {
        const point = middle.clone().addScaledVector(outward, 6);
        point.x += offset * side.x;
        point.z += offset * side.y;
        point.y = height;
        ray.set(point, outward.clone().negate());
        const hit = ray.intersectObject(mesh, false)[0];
        return hit ? 6 - hit.distance : -Infinity;
      }
      // Look for solid projection across the middle of the north wall. The thin
      // railings and roof cap are intentionally excluded by the thickness check.
      const ranges = [];
      let start;
      for (let y = B138.stats.YF + 1; y < building.top + 1; y += .12) {
        const d = projection(0, y);
        if (d > .55 && d > projection(4, y) + .45) {
          if (start === undefined) start = y;
        } else if (start !== undefined) {
          if (y - start > .52) ranges.push([start, y]);
          start = undefined;
        }
      }
      // Sample the curtain wall below the roof, where the engineering faculty
      // photograph shows flat panes facing three distinct directions.
      const { geometry } = mesh;
      const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal');
      const glazing = geometry.groups.find(group => group.materialIndex === 1);
      const [a, b] = building.p.slice(2, 4);
      const streetNormal = new THREE.Vector2(b[1] - a[1], a[0] - b[0]).normalize();
      const directions = new Set();
      for (let i = glazing.start; i < glazing.start + glazing.count; i++) {
        const vertex = geometry.index ? geometry.index.getX(i) : i;
        const y = position.getY(vertex);
        if (y < B138.stats.YF + 3 || y > B138.stats.YF + 12 || Math.abs(normal.getY(vertex)) > .03) continue;
        if (normal.getX(vertex) * streetNormal.x + normal.getZ(vertex) * streetNormal.y < .7) continue;
        directions.add(Math.round(THREE.MathUtils.radToDeg(Math.atan2(normal.getX(vertex), normal.getZ(vertex)))));
      }
      // Sight across the corner from the courtyard to the end wall. Both
      // exterior faces must be open at each landing and solid between levels.
      const [sideEnd, corner, courtEnd] = building.p.slice(4,7);
      const cornerPoint = new THREE.Vector3(corner[0],0,corner[1]);
      const axis = ([x,z]) => new THREE.Vector3(x-corner[0],0,z-corner[1]).normalize();
      const alongCourt = axis(courtEnd), alongEnd = axis(sideEnd);
      const from = cornerPoint.clone().addScaledVector(alongCourt,2).addScaledVector(alongEnd,-.4);
      const to = cornerPoint.clone().addScaledVector(alongCourt,-.4).addScaledVector(alongEnd,2);
      const sight = to.clone().sub(from).normalize();
      ray.far = from.distanceTo(to);
      function clearAt(y) {
        ray.set(new THREE.Vector3(from.x,B138.stats.YF+y,from.z),sight);
        return ray.intersectObject(mesh,false).length === 0;
      }
      return { floors: building.fl, ranges, glassDirections: [...directions], drawGroups: mesh.geometry.groups.length,
        landings: [0,1,2].map(i => [clearAt(6.6+i*5.2), clearAt(8.8+i*5.2)]) };
    });
    console.log('138 north elevation', JSON.stringify(result));
    assert.equal(result.floors, 6);
    assert.equal(result.ranges.length, 3, 'Three separate curved balcony fronts on the north end');
    assert.equal(result.glassDirections.length, 3, 'Three flat faces on the street-side glass tower');
    assert.deepEqual(result.landings, [[true,false],[true,false],[true,false]], 'Three openings through the courtyard corner');
    assert.equal(result.drawGroups, 3);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
