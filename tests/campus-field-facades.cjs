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
    await page.waitForFunction(() => window.ZoneNatsci?.ready && window.ZoneHumSoc?.ready && window.ZoneSouth?.ready && window.ZoneEng?.ready, null, { timeout: 120000 });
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
      const physics = g.BYDONG.get("56-1"), [sw, se, , nw] = physics.p;
      const east = new THREE.Vector3(se[0]-sw[0],0,se[1]-sw[1]).normalize();
      const westOrigin = new THREE.Vector3(sw[0]+.62*(nw[0]-sw[0]),0,sw[1]+.62*(nw[1]-sw[1])).addScaledVector(east,-2);
      const first = physics.top - 14.32;
      const steps = [-1.6,1.6,4.9,8.3,12.2].map(offset => {
        westOrigin.y = first + offset;
        return new THREE.Raycaster(westOrigin,east,0,35).intersectObject(physics.mesh,false)[0]?.distance;
      });
      const door = g.NODES[physics.door], old = g.BYDONG.get("56");
      const route = g.astar(physics.door,old.door);
      // The previous 56-1 staircase crossed its footprint. Test every segment nearby,
      // including the new passage between the two buildings, at 0.5 m intervals.
      const blocked = g.D.r.some(r => r.p.some((a,i) => {
        if(i===0) return false;
        const c=r.p[i-1], d=Math.hypot(a[0]-c[0],a[1]-c[1]);
        if(Math.min(a[0],c[0])>physics.bb[2] || Math.max(a[0],c[0])<physics.bb[0] ||
           Math.min(a[1],c[1])>physics.bb[3] || Math.max(a[1],c[1])<physics.bb[1])return false;
        for(let j=0;j<=Math.ceil(d*2);j++){
          const t=j/Math.max(1,Math.ceil(d*2));
          if(g.buildingAt(c[0]+t*(a[0]-c[0]),c[1]+t*(a[1]-c[1]))===physics)return true;
        }
        return false;
      }));
      const admin=g.BYDONG.get("57"),wall=admin.mesh;
      wall.updateWorldMatrix(true,false);
      const a57=admin.p[0],c57=admin.p.at(-1),span=Math.hypot(c57[0]-a57[0],c57[1]-a57[1]);
      const ux=(c57[0]-a57[0])/span,uz=(c57[1]-a57[1])/span;
      const north=(u,d)=>[a57[0]+ux*u+uz*d,a57[1]+uz*u-ux*d];
      const treads=Array.from({length:10},(_,i)=>{
        const [x,z]=north(span/2,4.87-.38*i),floor=Roads.surfaceH(x,z);
        const hit=distance([wall],new THREE.Vector3(x,floor+.8,z),new THREE.Vector3(0,-1,0));
        return [floor,hit];
      });
      const door57=g.NODES[admin.door],outside=north(.38-6.6*.5**1.32,5.36);
      const adminResult={treads,blocked:g.buildingAt(...outside)===admin,
        porch:!g.buildingAt(...north(span/2,-.6)),doorSolid:g.buildingAt(...north(span/2,-1.65))===admin,
        accessible:Math.hypot(door57[0]-183.9,door57[1]+415.9)<.25&&g.astar(admin.door,old.door)?.length>1};
      return { glazing, soffit, apartments, admin:adminResult, physics:{
        floors:physics.fl, height:physics.h, steps, blocked, accessible:route?.length>1&&!g.buildingAt(door[0],door[1])
      } };
    });
    assert.ok(buildings.glazing.every(d => d >= 3.88 && d < 4.2), "both upper window bands must be recessed");
    assert.ok(buildings.soffit !== null && buildings.soffit > 2 && buildings.soffit < 4, "canopy must cover the recessed lobby");
    assert.deepEqual(buildings.apartments.map(row => row[0]).sort(), [..."ABCDEFGHI"]);
    assert.ok(buildings.apartments.every(([,floors, height]) => floors === 5 && height === 14.95), "faculty housing register");
    const hall=buildings.physics;
    assert.equal(hall.floors,4);
    assert.ok(Math.abs(hall.height-14.32)<.01);
    assert.ok(hall.steps.every((d,i)=>Number.isFinite(d)&&(!i||d>hall.steps[i-1]+1)), "five ascending west-glass setbacks, including B1");
    assert.deepEqual([hall.blocked,hall.accessible],[false,true], "both paths outside the hall, connected entrance");
    const admin=buildings.admin;
    assert.ok(admin.treads.every(([floor,hit],i)=>hit!=null&&Math.abs(hit-.8)<.012&&
      (!i||Math.abs(floor-admin.treads[i-1][0]-.15)<.01)),"57 ground and all ten visible treads");
    assert.deepEqual([admin.blocked,admin.porch,admin.doorSolid,admin.accessible],[true,true,true,true],"57 wall, porch and north approach");
    console.log("PASS 57 north entrance, 16-1 window bands, 316 canopy underside, nine faculty housing footprints, 56-1 staggered facade and paths");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
