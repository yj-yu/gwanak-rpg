const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const base = process.argv[2] + '?role=student&server=off&gfx=low&tut=0';
    const disabled = await browser.newPage();
    const disabledRequests = [];
    const isModule = url => /\/yeongeon\.js(?:\?|$)/.test(url);
    const isHeavy = url => isModule(url) || /campus-yeongeon\.json|\/models\/yeongeon\/|\/evidence\/yeongeon/i.test(url);
    disabled.on('request', req => { if (isHeavy(req.url())) disabledRequests.push(req.url()); });
    await disabled.goto(base, { waitUntil: 'commit', timeout: 120000 });
    await disabled.waitForFunction(() => window.__g?.P &&
      document.querySelector('#loading')?.hidden, null, { timeout: 300000 });
    assert.equal(await disabled.evaluate(() => !!window.Yeongeon), false, 'default start must not evaluate the regional module');
    assert.deepEqual(disabledRequests, [], 'default Gwanak must not fetch Yeongeon map or models');
    // Board an ordinary campus shuttle. Every choice must be a stop on this line.
    const route = await disabled.evaluate(() => {
      const g = window.__g;
      window.GameMenu?.hideTitle?.();
      window.GameMenu?.close?.();
      g.setSpeed(0);
      const bus = g.SH.buses.find(b => !b.taken && b.line?.stops?.some(stop => stop !== b.stop));
      if (!bus || !g.SH.boardBus(bus, null, true)) throw Error('Could not board a campus shuttle');
      return [...new Set(bus.line.stops.filter(stop => stop !== bus.stop).map(stop => stop.name))];
    });
    const choices = disabled.locator('#cacts button');
    const labels = await choices.allTextContents();
    const stops = labels.map(label => label.replace(/ \(약 \d+분\)$/, ''));
    assert.deepEqual(stops.slice().sort(), route.slice().sort(), 'ordinary shuttle offers only its own stops');
    await choices.first().click();
    assert.equal(await disabled.evaluate(() => window.__g.P.busDest?.name), stops[0]);
    assert.equal(await disabled.locator('#card').isHidden(), true);
    await disabled.close();

    const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
    const mapRequests = [];
    const pageErrors = [];
    const disposalErrors = [];
    const heavyRequests = [];
    page.on('request', req => {
      if (req.url().includes('campus-yeongeon.json')) mapRequests.push(req.url());
      if (isHeavy(req.url())) heavyRequests.push(req.url());
    });
    page.on('pageerror', error => {pageErrors.push(error.message);console.error('Browser error:',error.stack||error.message);});
    page.on('console', msg => {
      if(msg.text().includes('[Yeongeon]')||msg.text().includes('[RegionTravel]')) console.log('Region log:',msg.text());
      if(msg.text().includes('[Yeongeon] resource disposal failed')) disposalErrors.push(msg.text());
    });
    await page.goto(base + '&yeongeon=1', {
      waitUntil: 'commit', timeout: 120000
    });
    await page.waitForFunction(() =>
      window.__g?.P &&
      document.querySelector('#loading')?.hidden, null, { timeout: 300000 });

    await page.evaluate(() => {
      window.GameMenu?.hideTitle?.();
      window.GameMenu?.close?.();
      window.__g.closeCard();
      window.__g.setSpeed(0);
    });
    await page.waitForTimeout(500);
    assert.equal(mapRequests.length, 0, 'Yeongeon map must stay lazy until the kiosk is used');

    const portal = await page.evaluate(() => {const g=window.__g, p=g.STOPS.find(s=>s.id==='gate')?.c||g.GATE;return [p[0]+5,p[1]+7];});
    assert.equal(await page.evaluate(()=>!!window.Yeongeon),false,'opt-in alone must not evaluate the regional module');
    await page.evaluate(({ x, z }) => {
      const g = window.__g;
      Object.assign(g.P, { x, z, mt: null, route: [], mtB: null, inside: null, contactActive: false });
      g.P.obj.visible = true;
      g.P.obj.position.set(x, g.standingHeight(x, z) + .05, z);
    }, { x: portal[0], z: portal[1] });
    await page.waitForTimeout(500);
    assert.deepEqual(heavyRequests, [], 'approaching the shuttle must not load region assets');
    const departure = await page.evaluate(() => {window.__g.P.yaw=0.73;return [window.__g.P.x, window.__g.P.z];});
    const board = page.locator('[data-key="yeongeon-board"]');
    const openBoard = async () => {
      await page.evaluate(() => document.activeElement?.blur?.());
      await page.keyboard.press('e');
      await board.waitFor({state:'visible',timeout:15000});
    };
    const assertStillGwanak = async () => {
      await page.waitForFunction(() => !window.Yeongeon.loading && !window.Yeongeon.active && !window.Yeongeon.root, null, {timeout:30000});
      const pos=await page.evaluate(()=>[window.__g.P.x,window.__g.P.z]);
      assert.ok(Math.hypot(pos[0]-departure[0],pos[1]-departure[1])<1);
    };
    await openBoard();
    assert.deepEqual(heavyRequests, [], 'opening the destination selection must not fetch assets');
    // Cancel while the JavaScript module itself is still downloading.
    let started;const moduleStarted=new Promise(resolve=>{started=resolve;});
    const moduleHold=route=>{started(route);};
    await page.route('**/yeongeon.js*',moduleHold);
    await board.click();
    const moduleRoute=await moduleStarted;
    await page.locator('[data-key="region-module-cancel"]').click();
    assert.equal(await page.evaluate(()=>!!window.Yeongeon),false);
    // tests/run.js serves game.local through an earlier Playwright route.
    // continue() bypasses that handler and attempts a real DNS/network request.
    await moduleRoute.fallback();
    await page.unroute('**/yeongeon.js*',moduleHold);
    try {
      await page.waitForFunction(()=>typeof window.Yeongeon?.enter==='function',null,{timeout:30000});
    } catch (error) {
      console.error('Module import after cancellation',JSON.stringify(await page.evaluate(()=>({moduleEvaluated:!!window.Yeongeon,enterType:typeof window.Yeongeon?.enter,cardHidden:document.querySelector('#card').hidden}))),heavyRequests,pageErrors);
      throw error;
    }
    assert.equal(mapRequests.length,0,'cancelled module download must not start a map request');
    assert.equal(await page.evaluate(()=>!!window.Yeongeon.root||window.Yeongeon.loading||window.Yeongeon.active),false);
    // A disconnected multiplayer session is still multiplayer: no region map request.
    const modeBlocked=await page.evaluate(async()=>{
      const mode=window.GwanakMode, original=mode.isSingle;
      mode.isSingle=()=>false;
      try{return await window.Yeongeon.enter();}finally{mode.isSingle=original;}
    });
    assert.equal(modeBlocked,false,'multiplayer visits must be blocked until channel isolation exists');
    assert.equal(mapRequests.length,0);
    await openBoard();
    // Keep the request pending while the player cancels. The route is released
    // afterwards, even if browser abort has already terminated the request.
    let pending;
    const hold = route => { pending=route; };
    await page.route('**/campus-yeongeon.json',hold);
    await board.click();
    await page.locator('[data-key="yeongeon-cancel"]').click();
    await assertStillGwanak();
    if(pending)await pending.abort().catch(()=>{});
    await page.unroute('**/campus-yeongeon.json',hold);
    await openBoard();
    const fail=route=>route.fulfill({status:503,body:'Unavailable'});
    await page.route('**/campus-yeongeon.json',fail);
    await board.click();
    await assertStillGwanak();
    await page.unroute('**/campus-yeongeon.json',fail);

    // A successful HTTP response can still contain an incomplete elevation grid
    // or corrupt coordinates. Reject before constructing any region meshes.
    const validFixture={campus:'yeongeon',origin:[126.951,37.462],
      bounds:[4400,-13200,4600,-13000],hm:{n:2,v:[34,34,34,34]},
      b:[{p:[[4410,-13190],[4420,-13190],[4420,-13180]]}],
      r:[{p:[[4400,-13100],[4600,-13100]]}],a:[],trees:[],entry:[4494,-13100]};
    const badMaps=[
      {...validFixture,hm:{n:2,v:[34]}},
      {...validFixture,r:[{p:[[4400,-13100],[null,-13100]]}]},
      // Finite but unsafe coordinates: outside the map, an offset kiosk
      // past the map boundary, and an arrival inside a building.
      {...validFixture,entry:[0,0]},
      {...validFixture,entry:[4599,-13100]},
      {...validFixture,b:[{p:[[4498,-13100],[4510,-13100],[4510,-13090],[4498,-13090]]}]}
    ];
    const beforeInvalid=await page.evaluate(()=>({count:window.__g.B.length,money:window.__g.P.pay}));
    for(const bad of badMaps){
      await openBoard();
      const invalid=route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(bad)});
      await page.route('**/campus-yeongeon.json',invalid);
      await board.click();
      await assertStillGwanak();
      const after=await page.evaluate(()=>({count:window.__g.B.length,money:window.__g.P.pay,
        root:!!window.Yeongeon.root,data:!!window.Yeongeon.data,loaded:window.Yeongeon.loaded,ready:window.Yeongeon.ready}));
      assert.deepEqual(after,{...beforeInvalid,root:false,data:false,loaded:false,ready:false},
        'malformed region must leave the Gwanak world and progress intact');
      await page.unroute('**/campus-yeongeon.json',invalid);
    }

    // Progress-card setup or closing can fail outside the map fetch itself.
    // A failed transfer must clear its loading lock and remain retryable.
    for(const fault of ['cardOpen','act','closeCard']){
      const requestCount=mapRequests.length;
      const failed=await page.evaluate(async fault=>{
        const g=window.__g,y=window.Yeongeon,original=g[fault];
        const snapshot=()=>({x:g.P.x,z:g.P.z,yaw:g.P.yaw,money:g.P.pay,count:g.B.length});
        const before=snapshot();
        let calls=0;
        g[fault]=function(...args){
          calls++;
          if(fault==='cardOpen')original.apply(this,args);
          throw Error('injected regional progress '+fault+' failure');
        };
        try{
          const result=await y.enter();
          return {before,after:snapshot(),result,calls,loading:y.loading,loaded:y.loaded,
            active:y.active,root:!!y.root,ready:y.ready};
        }finally{g[fault]=original;g.closeCard();}
      },fault);
      assert.deepEqual(failed.after,failed.before,'progress UI failure preserves Gwanak state');
      assert.equal(failed.result,false);
      assert.equal(failed.calls,1,'do not call the failing progress hook again');
      assert.equal(failed.loading,false,'clear the regional loading lock');
      assert.equal(failed.loaded,false);
      assert.equal(failed.active,false);
      assert.equal(failed.root,false);
      assert.equal(failed.ready,false);
      assert.equal(mapRequests.length,requestCount+(fault==='closeCard'?1:0));
      await assertStillGwanak();
    }

    // Fault injection after the real camera hook mutates state: a failed
    // arrival must roll back the avatar and remove every registered record.
    const failedArrival=await page.evaluate(async()=>{
      const g=window.__g,y=window.Yeongeon,original=g.faceTrail;
      const snapshot=()=>({x:g.P.x,z:g.P.z,yaw:g.P.yaw,money:g.P.pay,count:g.B.length,
        camYaw:g.camYaw,camPitch:g.camPitch,camDist:g.camDist});
      const before=snapshot();
      let calls=0;
      g.faceTrail=function(...args){calls++;original.apply(this,args);throw Error('injected arrival camera failure');};
      try{
        const result=await y.enter();
        return {before,after:snapshot(),result,calls,active:y.active,root:!!y.root,loaded:y.loaded,
          departure:!!y.departure,regional:g.B.filter(b=>b.yeongeon).length};
      }finally{g.faceTrail=original;}
    });
    assert.deepEqual(failedArrival.after,failedArrival.before,'arrival failure restores pose, camera and progress');
    assert.equal(failedArrival.result,false);
    assert.equal(failedArrival.calls,1);
    assert.equal(failedArrival.active,false);
    assert.equal(failedArrival.root,false);
    assert.equal(failedArrival.loaded,false);
    assert.equal(failedArrival.departure,false);
    assert.equal(failedArrival.regional,0);
    await assertStillGwanak();

    // A shared GLB load can remain unresolved even after cancellation.
    // Cancel the regional wait without releasing the mock, then prove a
    // late completion cannot attach to a subsequent, successful visit.
    await page.evaluate(() => {
      const assets=window.ASSETS, original=assets.loadModel;
      const probe=window.__lateYeongeonModel={started:false,original};
      assets.loadModel=function(key){
        if(key!=='yeongeon-daehan')return original.call(this,key);
        probe.started=true;
        return new Promise(resolve=>{probe.resolve=resolve;});
      };
    });
    await openBoard();
    await board.click();
    await page.waitForFunction(()=>window.__lateYeongeonModel.started,null,{timeout:180000});
    await page.locator('[data-key="yeongeon-cancel"]').click();
    await assertStillGwanak();
    await page.evaluate(()=>{window.ASSETS.loadModel=window.__lateYeongeonModel.original;});
    await openBoard();
    const beforeSuccess=mapRequests.length;
    await board.click();
    await page.waitForFunction(() =>
      window.Yeongeon?.active && window.Yeongeon.stats.buildings > 20,
      null, { timeout: 180000 });

    const lateResult=await page.evaluate(async()=>{
      const probe=window.__lateYeongeonModel, y=window.Yeongeon;
      const stale=new THREE.Group(), root=y.root, model=y.daehanModel;
      probe.resolve(stale);
      // Allow the pending promise and any continuation to run.
      await new Promise(resolve=>setTimeout(resolve,0));
      delete window.__lateYeongeonModel;
      return {attached:!!stale.parent,rootSame:y.root===root,modelSame:y.daehanModel===model};
    });
    assert.deepEqual(lateResult,{attached:false,rootSame:true,modelSame:true},
      'cancelled landmark must not attach to a subsequent visit');

    const state = await page.evaluate(() => {
      const y = window.Yeongeon, g = window.__g;
      const b = y.records.find(v => v.dong === 'D') || y.records[0];
      const invalidMaterials=[];
      y.root.traverse(o=>{
        if(!o.isMesh && !o.isSprite)return;
        for(const m of Array.isArray(o.material)?o.material:[o.material]){
          if(!m?.isMaterial)invalidMaterials.push(o.name || o.type);
        }
      });
      const terrain=y.root.getObjectByName('Yeongeon OSM-ground and Open-Meteo elevation');
      return {
        invalidMaterials,
        terrainUsesVertexColors:terrain?.material?.vertexColors === true,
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
    assert.deepEqual(state.invalidMaterials, [], 'every regional mesh and sprite must use a Three.js material');
    assert.equal(state.terrainUsesVertexColors, true, 'terrain must render its generated vertex colors');
    assert.ok(state.recordCount > 20);
    assert.equal(state.sampleMesh, true);
    assert.equal(state.collision, true);
    assert.equal(state.groundFinite, true);
    assert.equal(state.daehanLandmark, true);
    assert.equal(mapRequests.length, beforeSuccess+1, 'successful boarding fetches the map exactly once');

    const saveState=await page.evaluate(()=>{
      const g=window.__g, save=window.RPGSave;
      const actual=[g.P.x,g.P.z];
      const snapshot=save.collect();
      return {actual,pos:snapshot.character.pos,version:snapshot.version,
        money:snapshot.character.money,liveMoney:g.P.pay,active:window.Yeongeon.active};
    });
    assert.equal(saveState.version,2);
    assert.equal(saveState.active,true);
    assert.ok(Math.hypot(saveState.actual[0]-departure[0],saveState.actual[1]-departure[1])>1000);
    assert.ok(Math.hypot(saveState.pos.x-departure[0],saveState.pos.z-departure[1])<0.15,'v2 save must resume at Gwanak departure, not an unloaded region');
    assert.equal(saveState.money,saveState.liveMoney,'keep current progression in save');

    // Use the real v2 localStorage path, then reject an in-region load without
    // changing the live position or the character's current money.
    const slotCheck=await page.evaluate(()=>{
      const g=window.__g, s=window.RPGSave;
      const old=g.P.pay;
      g.P.pay=old+17;
      const saved=s.save("3",true);
      const stored=s.read("3");
      const pos=[g.P.x,g.P.z], money=g.P.pay;
      const loaded=s.load("3");
      const samePosition=g.P.x===pos[0]&&g.P.z===pos[1];
      const sameMoney=g.P.pay===money;
      const active=window.Yeongeon.active;
      s.del("3");
      g.P.pay=old;
      return {saved,stored:stored?.character,loaded,samePosition,sameMoney,active,expected:money};
    });
    assert.equal(slotCheck.saved,true);
    assert.equal(slotCheck.stored.money,slotCheck.expected);
    assert.ok(Math.hypot(slotCheck.stored.pos.x-departure[0],slotCheck.stored.pos.z-departure[1])<0.15);
    assert.equal(slotCheck.loaded,false,'loading a save while in Yeongeon must be rejected');
    assert.equal(slotCheck.samePosition,true);
    assert.equal(slotCheck.sameMoney,true);
    assert.equal(slotCheck.active,true);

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
      g.P.mt = null;g.P.route = [];g.P.mtB=null;
      g.P.obj.position.set(g.P.x, g.standingHeight(g.P.x,g.P.z)+.05,g.P.z);
      document.activeElement?.blur?.();
    });
    const returnState=await page.evaluate(()=>({inside:!!window.__g.P.inside,contactActive:!!window.__g.P.contactActive,smash:!!window.__g.SM.on,riding:!!window.__g.P.riding,vehicle:!!window.Vehicles?.riding?.(),taxi:!!window.Taxi?.riding?.(),pos:[window.__g.P.x,window.__g.P.z],returnPoint:window.Yeongeon.returnPoint}));
    console.log('Return kiosk before interaction',JSON.stringify(returnState));
    // A persistent camera exception must not be retried during rollback.
    await page.evaluate(()=>{
      const g=window.__g,y=window.Yeongeon,original=g.faceTrail;
      window.__returnFailure={original,root:y.root,count:g.B.length,
        x:g.P.x,z:g.P.z,yaw:g.P.yaw,camYaw:g.camYaw,camPitch:g.camPitch,camDist:g.camDist,calls:0};
      g.faceTrail=function(...args){window.__returnFailure.calls++;original.apply(this,args);throw Error('injected return camera failure');};
    });
    await page.keyboard.press('e');
    await page.locator('[data-key="yeongeon-return"]').click({timeout:15000});
    const failedReturn=await page.evaluate(()=>{
      const g=window.__g,y=window.Yeongeon,p=window.__returnFailure;
      g.faceTrail=p.original;delete window.__returnFailure;g.closeCard();
      return {calls:p.calls,active:y.active,rootSame:y.root===p.root,countSame:g.B.length===p.count,
        poseSame:g.P.x===p.x&&g.P.z===p.z&&g.P.yaw===p.yaw,
        cameraSame:g.camYaw===p.camYaw&&g.camPitch===p.camPitch&&g.camDist===p.camDist};
    });
    assert.deepEqual(failedReturn,{calls:1,active:true,rootSame:true,countSame:true,poseSame:true,cameraSame:true});
    await page.evaluate(()=>document.activeElement?.blur?.());
    await page.keyboard.press('e');
    await page.locator('[data-key="yeongeon-return"]').click({timeout:15000});
    try {
      await page.waitForFunction(() =>
        !window.Yeongeon.active && !window.Yeongeon.root && !window.Yeongeon.loaded,
        null, { timeout: 30000 });
    } catch(error) {
      console.error('Return after click',JSON.stringify(await page.evaluate(()=>({
        active:window.Yeongeon.active,loaded:window.Yeongeon.loaded,root:!!window.Yeongeon.root,
        pos:[window.__g.P.x,window.__g.P.z],returnPoint:window.Yeongeon.returnPoint,
        cardHidden:document.querySelector('#card').hidden,card:document.querySelector('#cwho').textContent,
        inside:!!window.__g.P.inside,riding:!!window.__g.P.riding
      }))),pageErrors);
      throw error;
    }
    const returned = await page.evaluate(() => [window.__g.P.x, window.__g.P.z]);
    assert.ok(Math.hypot(returned[0]-departure[0],returned[1]-departure[1]) < 1,
      'return to the recorded Gwanak departure location');
    assert.equal(await page.evaluate(() => window.__g.B.some(b => b.yeongeon)), false);
    assert.ok(Math.abs(await page.evaluate(()=>window.__g.P.yaw)-0.73)<0.001,'restore departure facing');
    // Revisit after a complete unload: fresh world, no duplicate records,
    // cached JS only, and exactly one disposal per owned terrain resource.
    const initialGwanakCount = await page.evaluate(() => window.__g.B.length);
    const moduleRequestsBeforeRevisit = heavyRequests.filter(isModule).length;
    const mapsBeforeRevisit = mapRequests.length;
    await openBoard();
    await board.click();
    await page.waitForFunction(() => window.Yeongeon?.active && window.Yeongeon.stats.buildings > 20,
      null, { timeout: 180000 });
    assert.equal(mapRequests.length, mapsBeforeRevisit + 1, 'revisit requests one map');
    assert.equal(heavyRequests.filter(isModule).length, moduleRequestsBeforeRevisit,
      'revisit reuses the already imported JS module');
    const revisit = await page.evaluate(() => {
      const y = window.Yeongeon, g = window.__g;
      const terrain = y.root.getObjectByName('Yeongeon OSM-ground and Open-Meteo elevation');
      const probe = window.__yeongeonDisposalProbe = {geometry:0, material:0, root:y.root};
      terrain.geometry.addEventListener('dispose', () => probe.geometry++);
      terrain.material.addEventListener('dispose', () => probe.material++);
      const counts = {records:y.records.length, registered:g.B.filter(b=>b.yeongeon).length,
        total:g.B.length};
      Object.assign(g.P,{x:y.returnPoint[0],z:y.returnPoint[1],mt:null,route:[],mtB:null});
      g.P.obj.position.set(g.P.x,g.standingHeight(g.P.x,g.P.z)+.05,g.P.z);
      document.activeElement?.blur?.();
      return counts;
    });
    assert.equal(revisit.records,state.recordCount);
    assert.equal(revisit.registered,revisit.records,'no duplicate regional building registrations');
    assert.equal(revisit.total,initialGwanakCount+revisit.records);
    await page.keyboard.press('e');
    await page.locator('[data-key="yeongeon-return"]').click({timeout:15000});
    await page.waitForFunction(() => !window.Yeongeon.active && !window.Yeongeon.root &&
      !window.Yeongeon.loaded, null, {timeout:30000});
    const afterRevisit = await page.evaluate(() => {
      const p=window.__yeongeonDisposalProbe, g=window.__g;
      const result={geometry:p.geometry,material:p.material,detached:p.root.parent===null,
        buildings:g.B.length,regional:g.B.filter(b=>b.yeongeon).length,pos:[g.P.x,g.P.z],yaw:g.P.yaw};
      delete window.__yeongeonDisposalProbe;
      return result;
    });
    assert.equal(afterRevisit.geometry,1,'owned terrain geometry disposed exactly once');
    assert.equal(afterRevisit.material,1,'owned terrain material disposed exactly once');
    assert.equal(afterRevisit.detached,true);
    assert.equal(afterRevisit.buildings,initialGwanakCount);
    assert.equal(afterRevisit.regional,0);
    assert.ok(Math.hypot(afterRevisit.pos[0]-departure[0],afterRevisit.pos[1]-departure[1])<1);
    assert.ok(Math.abs(afterRevisit.yaw-0.73)<0.001);
    console.log('Yeongeon revisit disposal passed',JSON.stringify(afterRevisit));
    assert.deepEqual(disposalErrors, [], 'no regional GPU resource disposal errors');
    assert.deepEqual(pageErrors, [], 'no uncaught browser errors');
    console.log('Yeongeon region smoke test passed', JSON.stringify(state));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
