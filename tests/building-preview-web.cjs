// node tests/run.js tests/building-preview-web.cjs
// Compare the first roof with the model that succeeds it, in the same browser.
// bq=0 removes the time-slicing delay in this geometry check.
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:1152,height:768}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // Capture the actual meshes just once, before any district can replace them.
    await page.addInitScript(() => {
      Object.defineProperty(window, '__g', {configurable:true, set(g) {
        Object.defineProperty(window, '__g', {value:g, configurable:true, enumerable:true, writable:true});
        window.earlyRoofs = [];
        for (const b of g.B) {
          const row = g.D.b[b.i];
          const high = Math.max(...row.p.map(([x,z]) => g.hAt(x,z)));
          if (!BuildingGeometry.shellProfile(row,b.ground,high,g.hAt)) continue;
          const mesh = b.mesh.geometry;
          mesh.computeBoundingBox();
          window.earlyRoofs.push({i:b.i, id:b.dong, raw:high+row.h, fl:b.fl, h:b.h,
            top:b.top, roof:b.mesh.position.y+mesh.boundingBox.max.y});
        }
      }});
    });
    const url = new URL(process.argv[2]);
    url.search = '?server=off&role=student&gfx=low&tut=0&bq=0';
    await page.goto(url.href,{waitUntil:'commit',timeout:120000});
    await page.waitForFunction(() => window.earlyRoofs &&
      ['CentralLib','ZoneHumSoc','ZoneEng','ZoneNatsci','ZoneArts','ZoneSouth','B200','B500','EngTowers','Sangsan']
        .every(k=>window[k]?.ready), null, {timeout:480000,polling:500});
    const data = await page.evaluate(() => earlyRoofs.map(s => {
      const b = __g.B.find(v => v.i===s.i);
      return {...s, final:b.top, floors:b.fl, record:CampusRegister[s.id],
        apartment:ZoneSouth.keyOf(b)==='122'?b.name:null};
    }));
    assert.ok(data.length>0);
    let previous=0, current=0;
    const library=[],apartments=[];
    for (const d of data) {
      if (d.id==='62'||d.id==='62-1') {
        assert.ok(Math.abs(d.roof-d.top)<.001 && Math.abs(d.top-d.final)<.001,'library roof at '+d.id);
        assert.equal(d.fl,d.floors,d.id);
        library.push(d.id);
        console.log('PASS',d.id,d.fl,'storeys, roof change (m)',(d.final-d.raw).toFixed(2),'->',(d.final-d.top).toFixed(2));
        continue;
      }
      if (d.apartment) {
        const from=Math.abs(d.final-d.raw),to=Math.abs(d.final-d.top);
        assert.equal(d.fl,5,d.apartment);
        assert.equal(d.floors,d.fl,d.apartment);
        assert.equal(d.h,14.95,d.apartment);
        assert.ok(Math.abs(d.roof-d.top)<.001 && to<.2 && to<from,'faculty housing '+d.apartment);
        apartments.push(d.apartment);
        console.log('PASS housing',d.apartment,from.toFixed(2),'->',to.toFixed(2));
        continue;
      }
      assert.equal(d.fl,d.record.floors,d.id);
      assert.equal(d.h,d.record.height,d.id);
      assert.equal(d.fl,d.floors,d.id);
      assert.ok(Math.abs(d.roof-d.top)<.001,'roof and label disagree at '+d.id);
      const a=Math.abs(d.raw-d.final), b=Math.abs(d.top-d.final);
      assert.ok(b<a,'check preview base at '+d.id+' (old '+a+', new '+b+')');
      previous+=a;
      current+=b;
    }
    assert.deepEqual(library.sort(),['62','62-1']);
    assert.deepEqual(errors,[]);
    assert.equal(apartments.sort().join(''),'ABCDEFGHI');
    const registered=data.length-library.length-apartments.length;
    assert.equal(registered,75);
    console.log('PASS',registered,'buildings, mean change in roof elevation (m)',
      (previous/registered).toFixed(2),'->',(current/registered).toFixed(2));
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
