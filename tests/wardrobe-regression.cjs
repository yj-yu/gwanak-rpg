// node tests/run.js tests/wardrobe-regression.cjs
// Keep the real campus adapter, Three.js, wardrobe UI, rig and GLBs. Only the
// surrounding world is a fixture. No real saves, accounts or game server.
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function exercise(browser, touch, interrupted = false) {
  const viewport = touch ? {width:390, height:844} : {width:960, height:720};
  const page = await browser.newPage({viewport, isMobile:touch, hasTouch:touch});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.setDefaultTimeout(45000);
  await page.route('**/wardrobe-test.html', r => r.fulfill({contentType:'text/html; charset=utf-8', body:
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>*{box-sizing:border-box}body{margin:0}#c{display:block;width:100vw;height:100vh}</style>' +
    '<canvas id="c"></canvas><canvas id="mini" style="display:none"></canvas>' +
    '<script src="/three.min.js"></script><script src="/gltf-loader.js"></script><script src="/campus-avatar.js"></script>'}));
  await page.addInitScript(bad => {
    if (location.hostname !== 'game.local' || sessionStorage.seeded) return;
    sessionStorage.seeded = '1';
    const old = {body:'f', ht:2, bw:1, colors:{top:'#fc17dd'}};
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('etaverse.avatar.v1', old);
    if (!bad) put('gwanak.avatar.koop.v1', old);
    put('seoulworld.avatar.v1', old);
    put('seoulworld.avatar.looks.v1', [old,null,old,null]);
    if (bad) put('koop.gwanak.looks.v2', 'broken');
    for (const slot of ['auto','1','2','3']) put('gwanak.rpg.v2.'+slot, {slot,level:7,bag:['card']});
    put('gwanak-net-v1', {fixture:'keep'});
  }, touch);
  let manifests = 0, templates = 0, metadata = 0;
  if (interrupted) {
    const invalid = r => r.fulfill({contentType:'application/json',body:'{'});
    await page.route('**/koop/data/npc/templates.json*', r => ++templates === 1 ? invalid(r) : r.fallback());
    await page.route('**/koop/data/avatar-meta.json*', r => ++metadata === 1 ? invalid(r) : r.fallback());
  }
  // On the phone, interrupt the first manifest. The real manager retries without a page reload.
  if (touch) await page.route('**/avatar-assets/manifest.json*', r => ++manifests === 1
    ? r.fulfill({contentType:'application/json',body:'{"bodies":'})
    : r.fallback());
  async function boot() {
    await page.goto(new URL('wardrobe-test.html', process.argv[2]).href);
    await page.evaluate(() => {
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, .05, 300);
      const renderer = new THREE.WebGLRenderer({canvas:document.querySelector('#c')});
      renderer.setSize(320, 240, false);
      const P = {obj:new THREE.Group(), x:0, z:0, yaw:0};
      scene.add(P.obj, new THREE.AmbientLight(0xffffff));
      camera.position.set(2, 2, 9);
      window.__rpg = {role:'student',started:true};
      window.styled = [];
      window.Titles = {recordOutfit: ids => styled.push(ids), positionToken: () => 'k00000d'};
      window.__g = {scene,camera,renderer,P,camYaw:.6,camPitch:.35,camDist:10,speed:1,npcs:[],
        hourOf:()=>13, toast(){}, clearWalkKeys(){ window.cleared = true; }};
      window.keys = [];
      window.original = {...localStorage};
      addEventListener('keydown', e => keys.push(e.key));
    });
    await page.waitForFunction(() => ['ready','failed'].includes(CampusAvatar.status));
    if (interrupted) {
      assert.equal(await page.evaluate(() => CampusAvatar.status), 'failed');
      assert.deepEqual([templates,metadata],[1,0]);
      await page.keyboard.press('v');
      await page.waitForFunction(() => CampusAvatar.status === 'failed');
      assert.deepEqual([templates,metadata],[2,1]);
      // Repeated open keys during the retry must join the same request.
      await page.evaluate(() => { CampusAvatar.open(); CampusAvatar.open(); });
      await page.waitForFunction(() => CampusAvatar.isOpen && document.querySelector('.aw-look'));
      assert.deepEqual([templates,metadata],[3,2]);
      assert.equal(await page.evaluate(() => CampusAvatar.error), '');
      await click('#aw-cancel');
    }
    if (touch) {
      await page.waitForFunction(() => window.__game?.avatar?.ready);
      assert(manifests >= 2, 'the real manifest was not retried');
    }
    assert.equal(await page.evaluate(() => CampusAvatar.status), 'ready');
    assert(await page.evaluate(() => CampusAvatar.attached));
  }
  async function frame(open) {
    await page.waitForFunction(() => __game.avatar.status === 'ready');
    const info = await page.evaluate(() => {
      const g = __g, r = g.renderer;
      const hidden = !!(g.fpv || g.P.riding || g.P.inside);
      g.P.obj.visible = !hidden;
      CampusAvatar.step(.03);
      CampusAvatar.frameCamera(g.camera);
      r.render(g.scene, g.camera);
      const host = g.P.obj.getObjectByName('koop-player');
      let seen = 0, skipped = 0, studio = 0;
      host.traverse(o => { if (o.isMesh && o.layers.isEnabled(30)) studio++; });
      if (g.P.obj.visible) host.traverseVisible(o => { if (o.isMesh) g.camera.layers.test(o.layers) ? seen++ : skipped++; });
      const p = CampusAvatar.profile;
      return {open:CampusAvatar.isOpen,
        editors:document.querySelectorAll('#avatar-wardrobe .aw-scroll *').length,
        cameras:document.querySelectorAll('#aw-camera').length,
        fit:[p.body,p.ht,p.top,p.legs,p.colors.top], seen, skipped, studio,
        camera:g.camera.layers.mask, hidden:hidden || window.ASSETS?.stats?.player === 'cat', error:r.getContext().getError(),
        failed:r.info.programs.some(x => x.diagnostics?.runnable === false)};
    });
    assert.equal(info.open, open);
    assert.equal(info.cameras, open ? 1 : 0, 'one preview camera while open');
    if (!open) assert.equal(info.editors, 0, 'closed wardrobe retained its editable rows');
    assert.equal(info.error, 0);
    assert(!info.failed);
    assert.equal(info.skipped, 0, 'outfit excluded from camera layers');
    if (open || !info.hidden) assert(info.seen > 0, 'missing player model');
    else assert.equal(info.seen, 0, 'normal view should hide the human model again');
    if (open) assert.equal(info.camera, 1 << 30, 'studio must follow a cold start as an animal');
    else { assert.equal(info.studio, 0); assert.equal(info.camera, 1); }
    return info.fit;
  }
  async function open() {
    await page.keyboard.press('v');
    await page.waitForFunction(() => CampusAvatar.isOpen && document.querySelector('.aw-look') &&
      document.querySelector('#avatar-style-css')?.sheet);
  }
  const click = selector => touch ? page.locator(selector).first().tap() : page.locator(selector).first().click();
  const slots = () => page.locator('.aw-look button:first-child').evaluateAll(a => a.map(x => !x.disabled));
  try {
    await boot();
    const initial = await frame(false);
    const publicOutfit = () => page.evaluate(() => CampusAvatar.netLook()?.av1);
    const base = await publicOutfit();
    assert.ok(base);
    assert.notEqual(initial[1], 2, 'legacy profile was imported');
    await open();
    assert.deepEqual(await slots(), [false,false,false,false]);
    assert(await page.evaluate(() => window.cleared));
    if (interrupted) {
      await checkBrokenOutfit(page, frame, click, slots, initial);
      await checkShadowPose(page);
      assert.deepEqual(errors, []);
      return;
    }
    if (touch) {
      const b = await page.locator('#avatar-wardrobe').boundingBox();
      assert(b.y > viewport.height * .38 && b.y+b.height <= viewport.height+1, 'leave space for the character');
    }
    for (const key of ['w','e','m','Tab']) await page.keyboard.press(key);
    assert.deepEqual(await page.evaluate(() => keys), ['v']);
    await click('.aw-cover[aria-pressed="false"]');
    const chosen = await frame(true);
    assert.notDeepEqual(chosen, initial);
    assert.ok(await publicOutfit() === base, 'the fitting room preview is private');
    if (touch) {
      await page.evaluate(() => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function(k,v) {
          if (this === localStorage && /^(gwanak\.avatar\.koop|koop\.gwanak\.looks)\./.test(k))
            throw new DOMException('quota', 'QuotaExceededError');
          return write.call(this,k,v);
        };
        window.restoreWrites = () => { Storage.prototype.setItem = write; };
      });
      const notice = page.locator('#avatar-wardrobe [role=alert]');
      await click('.aw-save');
      await notice.waitFor();
      assert.deepEqual(await slots(), [false,false,false,false]);
      await click('#aw-ok');
      assert.deepEqual(await frame(true), chosen);
      await page.keyboard.press('Escape');
      assert.deepEqual(await frame(true), chosen);
      assert.match(await notice.innerText(), /저장 공간이 모자라요/);
      assert.equal(await page.evaluate(() => styled.length), 0, 'no credit for failed saves');
      assert.ok(await publicOutfit() === base, 'a failed save keeps the public outfit');
      await page.evaluate(() => restoreWrites());
    }
    await click('.aw-save');
    assert.ok(await publicOutfit() === base, 'a local slot is not the active outfit');
    assert.equal(await page.locator('#avatar-wardrobe [role=alert]').count(), 0);
    await click('#aw-ok');
    await page.waitForFunction(() => !CampusAvatar.isOpen);
    assert.deepEqual(await frame(false), chosen);
    const credit = await page.evaluate(() => [styled, CampusAvatar.netLook()]);
    assert.equal(credit[0].length, 1, 'one successful change');
    assert.equal(credit[0][0].length, 4);
    assert(credit[0][0].every(id => typeof id === 'string' && id));
    assert.equal(credit[1].acc, 'k00000d');
    assert.match(credit[1].av1, /^[a-z0-9]{2,16}$/);
    assert.ok(credit[1].av1 !== base, 'the saved outfit is published');
    const changed = await page.evaluate(() => [...new Set([...Object.keys(original),...Object.keys(localStorage)])]
      .filter(k => original[k] !== localStorage.getItem(k)).sort());
    assert.deepEqual(changed, ['gwanak.avatar.koop.v2','koop.gwanak.looks.v2','koop.gwanak.skin.v2']);
    assert.equal(await page.locator('#mini').evaluate(e => e.style.display), 'none');
    await boot();
    assert.deepEqual(await frame(false), chosen);
    await open();
    assert.deepEqual(await slots(), [true,false,false,false]);
    await click('.aw-looks .aw-palette[aria-pressed="false"]');
    assert.notDeepEqual(await frame(true), chosen);
    await click('#aw-cancel');
    assert.deepEqual(await frame(false), chosen);
    assert.equal(await page.evaluate(() => styled.length), 0, 'no credit for reload or cancel');
    assert.ok(await publicOutfit() === credit[1].av1, 'cancel after a reload preserves the saved outfit');
    await page.evaluate(() => { __g.fpv = true; });
    await open();
    await frame(true);
    await page.keyboard.press('Escape');
    assert.deepEqual(await frame(false), chosen);
    assert.deepEqual(await page.evaluate(() => keys), ['v','v']);
    // The main loop hides the actor while riding or inside. Only the wardrobe uses the preview layer.
    await page.evaluate(() => { __g.fpv = false; });
    // Reopening in the same frame used to adopt the outfit we just discarded.
    // Check both Cancel and Undo + close while the original meshes are loading.
    for (const action of ['cancel','undo']) {
      await open();
      await click('.aw-cover[aria-pressed="false"]');
      assert.notDeepEqual(await frame(true), chosen);
      await page.evaluate(action => {
        if (action === 'cancel') document.querySelector('#aw-cancel').click();
        else {
          document.querySelector('.aw-history').click();
          CampusAvatar.close();
        }
        window.dispatchEvent(new KeyboardEvent('keydown', {key:'v', code:'KeyV', bubbles:true, cancelable:true}));
      }, action);
      await page.waitForFunction(() => CampusAvatar.isOpen && document.querySelector('.aw-look'));
      assert.deepEqual(await frame(true), chosen, action + ' should restore the original outfit');
      await click('#aw-ok');
      await page.waitForFunction(() => !CampusAvatar.isOpen);
      assert.deepEqual(await frame(false), chosen, action + ' must not bring back discarded clothes');
      assert.equal(await page.evaluate(() => styled.length), 0);
    }
    for (const state of ['riding','inside']) {
      await page.evaluate(k => { __g.P[k] = {}; __g.P.obj.position.set(4,.5,-3); }, state);
      await open();
      assert.deepEqual(await frame(true), chosen);
      // While boarding, the actor moves to the door before the map coordinates change.
      assert(await page.evaluate(() => {
        const point = __g.P.obj.position.clone();
        point.y += .85;
        point.project(__g.camera);
        const panel = document.querySelector('#avatar-wardrobe').getBoundingClientRect();
        const centre = (panel.left > 0 ? panel.left : innerWidth) / 2;
        return Math.abs((1 + point.x) * innerWidth / 2 - centre) < 3 && Math.abs(point.y) < 1;
      }), 'the actor must stay in the preview');
      await click('#aw-cancel');
      assert.deepEqual(await frame(false), chosen);
      assert(await page.evaluate(k => !!__g.P[k], state));
      await page.evaluate(k => { __g.P[k] = null; __g.P.obj.position.set(0,0,0); }, state);
    }
    // The outfit belongs to the human avatar. Keep the current animal and its rig when the preview closes.
    await page.evaluate(() => {
      const obj = __g.P.obj;
      window.ASSETS = {stats:{player:'cat'}, NONHUMAN:{cat:{}}, forget() { throw Error('animal unregistered'); }};
      obj.getObjectByName('koop-player').removeFromParent(); // A cold start as a cat has never had a human host.
      obj.userData.model = new THREE.Group();
      obj.add(obj.userData.model);
    });
    await frame(false);
    await open();
    assert.deepEqual(await frame(true), chosen);
    assert.equal(await page.evaluate(() => __g.P.obj.userData.model.visible), false);
    await click('#aw-cancel');
    assert.deepEqual(await frame(false), chosen);
    await page.evaluate(() => {
      const obj = __g.P.obj;
      if (!obj.userData.model.visible || ASSETS.stats.player !== 'cat') throw Error('lost animal');
      obj.remove(obj.userData.model);
      delete obj.userData.model;
      delete window.ASSETS;
    });
    assert.deepEqual(await frame(false), chosen);
    if (touch) await checkNpc(page);
    else {
      await checkTransfer(page, frame, open, click, initial);
      await checkShadowPose(page);
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

// Hair is attached to the live head. Every body part actually drawn in the
// same frame must use that pose, also on frames between shadow map updates.
async function checkShadowPose(page) {
  const results = await page.evaluate(() => {
    const {P,scene,camera,renderer} = __g;
    const sun = new THREE.DirectionalLight(0xffffff, .75);
    sun.position.set(1,5,2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(128,128);
    scene.add(sun,sun.target);
    renderer.shadowMap.autoUpdate = false;
    const matrix = new THREE.Matrix4(), samples = [];
    const basis = new THREE.Matrix4(), drawn = new THREE.Matrix4();
    let sample;
    const body = P.obj.getObjectByName('koop-player');
    body.traverse(m => {
      if (!m.isSkinnedMesh) return;
      const shadow = m.onAfterShadow, colour = m.onAfterRender;
      // Attached skinning uses model * inverseBind * palette. The wardrobe
      // can store the palette relative to a joint and offset inverseBind.
      // Check both draw passes before the real callbacks restore the CPU bind.
      function check() {
        const sk = m.skeleton;
        basis.multiplyMatrices(m.matrixWorld, m.bindMatrixInverse);
        sk.bones.forEach((bone,i) => {
          matrix.multiplyMatrices(bone.matrixWorld, sk.boneInverses[i]);
          drawn.fromArray(sk.boneMatrices,16*i).premultiply(basis);
          for (let j=0; j<16; j++) {
            sample.worst = Math.max(sample.worst, Math.abs(matrix.elements[j]-drawn.elements[j]));
          }
        });
      }
      m.onAfterShadow = function(...args) {
        sample.shadows++;
        check();
        shadow.apply(this,args);
      };
      m.onAfterRender = function(...args) {
        sample.draws++;
        check();
        colour.apply(this,args);
      };
    });
    for (const stride of [1,2,3,4,6,0]) {
      renderer.shadowMap.enabled = !!stride;
      for (let frame=0; frame<12; frame++) {
        sample = {stride,frame,draws:0,shadows:0,worst:0};
        renderer.shadowMap.needsUpdate = !!stride && frame%stride===0;
        // A change of spawn point, then a short walk.
        P.x = (frame-6)*.3+(frame>=1?4:0);
        P.z = frame*.04;
        P.obj.position.set(P.x,0,P.z);
        P.obj.rotation.y = P.yaw = .9;
        CampusAvatar.step(.065);
        camera.position.set(P.x+1.65,1.7,P.z-2.25);
        camera.lookAt(P.x,.9,P.z);
        renderer.render(scene,camera);
        samples.push(sample);
      }
    }
    return samples;
  });
  for (const s of results) {
    assert.equal(s.shadows>0, !!s.stride && s.frame%s.stride===0);
    assert(s.draws>=4 && s.worst<.0001, 'out of sync with head '+JSON.stringify(s));
  }
}

async function checkBrokenOutfit(page, frame, click, slots, initial) {
  // A new garment fails after the default actor and wardrobe are already usable.
  const state = () => page.evaluate(() => ({
    open:CampusAvatar.isOpen, alert:!!document.querySelector('.aw-save-error[role=alert]'),
    saved:!!localStorage.getItem('gwanak.avatar.koop.v2'),
    slot:!!JSON.parse(localStorage.getItem('koop.gwanak.looks.v2') || '[]')?.[0]?.top,
    events:styled.length, top:CampusAvatar.profile.top,
  }));
  let broken = true, attempts = 0;
  const url = /\/avatar-assets\/.*\.glb(?:\?.*)?$/;
  const intercept = route => {
    if (!broken) return route.fallback();
    attempts++;
    return route.fulfill({status:200,contentType:'model/gltf-binary',body:'invalid'});
  };
  await page.route(url,intercept);
  await click('.aw-cover[aria-pressed="false"]');
  await page.waitForFunction(() => __game.avatar.status!=='loading');
  assert(attempts>0, 'a real garment should be requested');
  const selected = await state();
  await click('.aw-save');
  await page.waitForFunction(() => __game.avatar.status!=='loading');
  const slot = await state();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __game.avatar.status!=='loading');
  const closed = await state();
  console.log('broken wardrobe', JSON.stringify({attempts,selected,slot,closed}));
  for (const point of [selected,slot,closed]) {
    assert.equal(point.saved,false);
    assert.equal(point.slot,false);
    assert.equal(point.events,0);
    assert.equal(point.top,initial[2]);
    assert(point.open && point.alert, 'keep wardrobe open with an explanation');
  }
  assert.deepEqual(await slots(), [false,false,false,false]);
  assert.deepEqual(await frame(true),initial);
  broken = false;
  await click('#aw-ok');
  await page.waitForFunction(() => !CampusAvatar.isOpen);
  const chosen = await frame(false);
  assert.notDeepEqual(chosen,initial);
  assert((await state()).saved);
  assert.equal((await state()).events,1);
  assert.deepEqual(await page.evaluate(() => {
    const p=JSON.parse(localStorage.getItem('gwanak.avatar.koop.v2'));
    return [p.body,p.ht,p.top,p.legs,p.colors.top];
  }),chosen);
  await page.unroute(url,intercept);
}

// Replay the real storage import in this disposable tab. No game server or account.
// A failed apply keeps pending progress but must not change the actor on screen.
async function checkTransfer(page, frame, open, click, initial) {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname,'..','net.js'),'utf8');
  const part = (from,to) => {
    const i = source.indexOf(from), j = source.indexOf(to,i);
    assert(i >= 0 && j > i);
    return source.slice(i,j);
  };
  await page.evaluate(async code => {
    let ok = true;
    const save = {apply:() => ok};
    const install = new Function('RS','G','me','PENDING','ST','saveST','setTimeout',
      'let holdSave = false;' + code + ';return {applyBlob,lsBundle};');
    const adapter = install(() => save, __g, {id:'fixture'}, 'gwanak.net.pending', {}, () => {}, () => {});
    const key = 'gwanak.avatar.koop.v2', retired = 'gwanak.avatar.koop.v1';
    await CampusAvatar.apply({body:'f', ht:2, colors:{top:'#c704da'}});
    const other = adapter.lsBundle().o[key];
    await CampusAvatar.apply({body:'m', ht:-1, colors:{top:'#dfe101'}});
    window.restoreFixture = (kind,success=true) => {
      ok = success;
      const ls = kind === 'partial' ? {} : kind === 'legacy' ? {[retired]:localStorage[retired]} : {[key]:other};
      adapter.applyBlob(JSON.stringify({ls,lsFull:kind==='legacy',rpg:{character:{role:'student',level:9}}}),123);
    };
  }, part('const LS_SKIP =','function myLook()') + part('function applyBlob(','/* 새로 고침 뒤,'));
  const receive = kind => page.evaluate(k => restoreFixture(k), kind);
  assert.equal((await frame(false))[4], '#dfe101');
  await receive('current');
  const incoming = await frame(false);
  assert.equal(incoming[4], '#c704da');
  await receive('partial');
  assert.deepEqual(await frame(false), incoming);
  await open();
  await click('.aw-looks .aw-palette[aria-pressed="false"]');
  const draft = await frame(true);
  assert.notDeepEqual(draft,incoming);
  await receive('legacy');
  assert.deepEqual(await frame(true), draft);
  const published = await page.evaluate(() => CampusAvatar.netLook()?.av1);
  await click('#aw-cancel');
  assert.deepEqual(await frame(false), initial);
  assert.ok(await page.evaluate(() => CampusAvatar.netLook()?.av1) === published,
    'the restored appearance is public while a local draft is open');
  await receive('current');
  assert.deepEqual(await frame(false), incoming);
  await receive('legacy');
  assert.deepEqual(await frame(false), initial);
  assert(await page.evaluate(() => !localStorage['gwanak.avatar.koop.v2'] &&
    JSON.parse(localStorage['gwanak.rpg.v2.auto']).character.level === 9 && !localStorage['gwanak.net.pending']));
  await page.evaluate(() => restoreFixture('current',false));
  assert.deepEqual(await frame(false), initial);
  assert(await page.evaluate(() => !!localStorage['gwanak.net.pending']));
}

// The conversation search uses the player, not camera distance.
// Check actual attached meshes, including when 12 others fill the mobile cap.
async function checkNpc(page) {
  await page.evaluate(() => {
    const g = __g;
    g.fpv = false;
    window.GFX = {tier:'low'};
    window.student = (x,z,vis=true) => {
      const obj = new THREE.Group();
      obj.position.set(x,0,z); obj.visible = vis; g.scene.add(obj);
      const n = {id:g.npcs.length+1, x,z,obj,vis,name:'재학생',path:[],sched:[],arch:'fresh',bubT:0};
      g.npcs.push(n);
    };
    student(1.6,-1); student(130,26); student(1,0,false);
    window.cam = d => { g.camera.position.set(0,1.65+d*Math.sin(.4),d*Math.cos(.4)); g.camera.lookAt(0,1.65,0); };
    cam(83);
  });
  async function check(expected, near) {
    await page.waitForFunction(([count,visible]) => {
      CampusAvatar.step(.08);
      const drawn = __g.npcs.filter(n => {
        let seen = false;
        n.obj.traverseVisible(o => { if (o.isMesh && __g.camera.layers.test(o.layers)) seen = true; });
        return seen;
      }).map(n => n.id);
      return drawn.includes(1) === visible && !drawn.includes(2) && !drawn.includes(3) && drawn.length === count &&
        CampusAvatar.dressed.filter(d => d.kind === 'npc').length === count;
    }, [expected,near]);
  }
  await check(1, true);
  await page.evaluate(() => {
    cam(12);
    for (let i=0; i<12; i++) student((i%4-1.5)*.8,7+Math.floor(i/4)*.9);
  });
  await check(9, true);
  await page.evaluate(() => { const n = __g.npcs[0]; n.obj.visible = n.vis = false; });
  await check(9, false);

  // Special characters participate through a separate scene group. Use the real
  // library NPC's schedule and E hint, with a minimal building and a stand-in rig.
  await page.evaluate(() => {
    Object.assign(__g, {BYDONG:new Map([['62',{door:0,c:[-5,-4]}]]), NODES:[[-5,-4]],
      wday:()=>1, hAt:()=>0, dayIdx:()=>1});
    window.RPG = {_:{}};
    window.RPGX = {_story:{}};
    window.FunHub = {add(){}};
    const card = document.createElement('div');
    card.hidden = true; card.id = 'card'; document.body.append(card);
    window.ASSETS = {ready:true, makePerson(kind) {
      const body = new THREE.Group();
      Object.assign(body.userData,{rig:{},kind});
      return body;
    }};
    CampusAvatar.step(.03);
  });
  await page.addScriptTag({url:new URL('special-npcs.js',process.argv[2]).href});
  await page.waitForFunction(() => window.SpecialNPC?.D);
  for (const [distance, count] of [[12,9],[83,1]]) {
    await page.evaluate(d => cam(d),distance);
    await page.waitForFunction(expected => {
      SpecialNPC.frame();
      CampusAvatar.step(.08);
      const target = SpecialNPC.talkTarget;
      return target && target === SpecialNPC.RT.seat?.obj && RPGX.hint('')?.includes('<kbd>E') &&
        target.getObjectByName('koop-person')?.visible && CampusAvatar.dressed.length === expected;
    }, count);
  }
  await page.evaluate(() => { __g.P.x = 500; });
  await page.waitForFunction(() => {
    SpecialNPC.frame();
    CampusAvatar.step(.08);
    return !SpecialNPC.talkTarget && !SpecialNPC.active('seat') && !SpecialNPC.RT.seat.obj.getObjectByName('koop-person');
  });
}

(async () => {
  const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    await exercise(browser,false,true);
    for (const touch of [false,true]) await exercise(browser,touch);
    console.log('PASS wardrobe reset, interrupted outfit and retry, save transfer, asset retry, rig visibility, moving pose with intermittent shadows, save/cancel, shortcuts, first person, shuttle, animal and nearby mobile NPC');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
