// Run against a local game URL with node tests/run.js tests/campus-field-facades.cjs
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.CHROME_ANGLE ? ["--use-angle=" + process.env.CHROME_ANGLE] : []
  });
  try {
    const page = await browser.newPage();
    const url = new URL(process.argv[2]);
    url.searchParams.set("server", "off");
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.ZoneHumSoc?.ready && window.ZoneSouth?.ready && window.ZoneEng?.ready, null, { timeout: 120000 });
    const buildings = await page.evaluate(() => {
      const g = __g;
      function distance(meshes, origin, direction) {
        for (const mesh of meshes) mesh.updateWorldMatrix(true, false);
        const ray = new THREE.Raycaster(origin, direction, 0, 12);
        return ray.intersectObjects(meshes, false)[0]?.distance ?? null;
      }
      const social = g.BYDONG.get("16-1");
      // Sample the balcony glass above the stairs, away from mullions and the white surround.
      const [a, c] = social.p.slice(5, 7);
      const out = new THREE.Vector3(c[1]-a[1], 0, a[0]-c[0]).normalize();
      const center = new THREE.Vector3(a[0]+.35*(c[0]-a[0]), 0, a[1]+.35*(c[1]-a[1]));
      const glazing = [3, 7].map(belowRoof => {
        const start = center.clone().addScaledVector(out, 3);
        start.y = social.top - belowRoof;
        return distance([social.mesh], start, out.clone().negate());
      });
      const lab = g.BYDONG.get("316");
      const engineering = [];
      g.scene.traverse(mesh => { if (mesh.isMesh && mesh.name.startsWith("zone-eng-")) engineering.push(mesh); });
      // On the west side, 1.3 m inside the upper wall is still outside the recessed lobby.
      const soffit = distance(engineering, new THREE.Vector3(-75.64,lab.ground+.6,1613.91), new THREE.Vector3(0,1,0));
      const apartments = g.B.filter(b => ZoneSouth.keyOf(b) === "122").map(b => [b.name,b.fl,b.h]);
      return { glazing, soffit, apartments };
    });
    assert.ok(buildings.glazing.every(d => d >= 3.88 && d < 4.2), "both upper window bands must be recessed");
    assert.ok(buildings.soffit !== null && buildings.soffit > 2 && buildings.soffit < 4, "canopy must cover the recessed lobby");
    assert.deepEqual(buildings.apartments.map(row => row[0]).sort(), [..."ABCDEFGHI"]);
    assert.ok(buildings.apartments.every(([,floors, height]) => floors === 5 && height === 14.95), "faculty housing register");
    console.log("PASS 16-1 window bands, 316 canopy underside, nine faculty housing footprints");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
