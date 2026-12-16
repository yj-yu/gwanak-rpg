// Run with Node and Playwright. CHROME can point to an installed Chromium.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

function makeWorld() {
  const T = THREE;
  const renderer = new T.WebGLRenderer({canvas:document.getElementById('c')});
  renderer.setSize(32, 32);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(45, 1, 0.1, 500);
  camera.position.set(0, 2, 8);
  camera.lookAt(0, 0, 0);
  const sun = new T.DirectionalLight();
  sun.castShadow = true;
  scene.add(sun, sun.target, new T.HemisphereLight());
  const uniforms = {top:{value:new T.Color()}, hor:{value:new T.Color()}, sunDir:{value:new T.Vector3()}, sunCol:{value:new T.Color()}};
  const skyDome = new T.Mesh(new T.SphereGeometry(100, 8, 4), new T.ShaderMaterial({uniforms}));
  const mat = new T.MeshStandardMaterial(), geometry = new T.BoxGeometry();
  const box = new T.Mesh(geometry, mat), instanced = new T.InstancedMesh(geometry, mat, 1);
  box.position.x = -1;
  instanced.setMatrixAt(0, new T.Matrix4().makeTranslation(1, 0, 0));
  scene.add(skyDome, box, instanced);
  window.__g = {scene, camera, renderer, skyDome, B:[], P:{x:0,z:0}, D:{bounds:[-10,-10,10,10], a:[], b:[], r:[]},
    dayIdx:()=>0, hourOf:()=>12, hAt:()=>0};
  let clock = 100;
  Object.defineProperty(performance, 'now', {value:()=>clock});
  window.frame = ms => { clock += ms; renderer.render(scene, camera); };
  window.snapshot = () => ({
    tier: GFX.tier, type: renderer.shadowMap.type, version: mat.version,
    snow: scene.children.find(o => o.isPoints).material.id,
  });
}

async function checkContextRecovery(page) {
  for (const [start, recovered] of [['high','mid'], ['low','ultralow']]) {
    const before = await page.evaluate(start => {
      GFX.set(start); frame(1000);
      const gl = __g.renderer.getContext();
      window.lossExtension = gl.getExtension('WEBGL_lose_context');
      if (!lossExtension) throw Error('WEBGL_lose_context is unavailable');
      const state = {env:Render.envMap.uuid, cube:Render.envCube.uuid, errors:GFX.stats().errors, post:GFX.stats().post};
      lossExtension.loseContext();
      return state;
    }, start);
    assert.equal(before.post, start === 'high');
    await page.waitForFunction(() => window.__gwCtxLost === true);
    assert.equal(await page.evaluate(() => {
      frame(16);
      return __g.renderer.getContext().isContextLost() && !Render.envMap && !Render.envCube && !__g.scene.environment;
    }), true);
    await page.evaluate(() => lossExtension.restoreContext());
    await page.waitForFunction(() => window.__gwCtxLost === false);
    const after = await page.evaluate(() => {
      frame(16);
      const r = __g.renderer, gl = r.getContext();
      const box = __g.scene.children.find(o => o.material?.isMeshStandardMaterial);
      return {tier:GFX.tier, why:GFX.stats().why, errors:GFX.stats().errors, env:Render.envMap.uuid, cube:Render.envCube.uuid,
        envBound:__g.scene.environment === Render.envMap, roadBound:roadPair.surface.envMap === Render.envCube,
        program:gl.isProgram(r.properties.get(box.material).currentProgram.program)};
    });
    assert.equal(after.tier, recovered);
    assert.equal(after.why, 'ctx-restore');
    assert.equal(after.errors, before.errors);
    assert.ok(after.program && after.envBound && after.roadBound);
    assert.notEqual(after.env, before.env); assert.notEqual(after.cube, before.cube);
  }
  assert.deepEqual(await page.evaluate(() => {
    GFX.set('high'); frame(1000);
    const hdr = GFX.stats().post;
    GFX.set('mid'); frame(1000);
    return [hdr, GFX.tier, GFX.stats().post];
  }), [true, 'mid', false]);
}

async function check(browser, mobile) {
  const page = await browser.newPage({viewport:{width:mobile ? 390 : 1000, height:800}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', m => {
    if (/THREE\.WebGLProgram: Shader Error|VALIDATE_STATUS false/.test(m.text())) errors.push(m.text());
  });
  await page.setContent('<div id="loading" hidden></div><canvas id="c"></canvas>');
  await page.addScriptTag({path:path.join(__dirname, '../three.min.js')});
  await page.addScriptTag({path:path.join(__dirname, '../perf.js')});
  await page.evaluate(makeWorld);
  await page.addScriptTag({path:path.join(__dirname, '../render.js')});
  const defaultQuality = () => [GFX.mode, GFX.tier];
  assert.deepEqual(await page.evaluate(defaultQuality), ['mid', 'mid']);
  await page.evaluate(() => { for (let i = 0; i < 80; i++) frame(100); });
  assert.deepEqual(await page.evaluate(defaultQuality), ['mid', 'mid'], 'slow frames must keep the default medium quality');
  if (!mobile) {
    await page.evaluate(() => { for (let i = 0; i < 300; i++) frame(16); });
    assert.deepEqual(await page.evaluate(defaultQuality), ['mid', 'mid'], 'fast frames must keep the default medium quality');
    assert.deepEqual(await page.evaluate(() => GFX.stats().auto), []);
  }
  if (!mobile) {
    const detail = await page.evaluate(async () => {
      const {scene, renderer} = __g;
      if (!renderer.extensions.has('KHR_parallel_shader_compile')) {
        const meshes = Array.from({length:3}, () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial()));
        for (const mesh of meshes) scene.add(mesh);
        const [ground, one, two] = meshes;
        Render.prepareDetail(ground, {keepVisible:true});
        Render.prepareDetail(one); Render.prepareDetail(two);
        const visible = () => meshes.map(m => m.layers.mask);
        const masks = [visible()];
        frame(16); masks.push(visible());
        frame(16); masks.push(visible());
        for (const mesh of meshes) {scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}
        return {parallel:false, masks};
      }
      const material = new THREE.MeshStandardMaterial({transparent:true, side:THREE.DoubleSide});
      material.customProgramCacheKey = () => 'staged-glass-test';
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
      scene.add(mesh);
      const compile = renderer.compile, programs = [];
      let allowed = 0;
      renderer.compile = function(object, ...args) {
        const result = compile.call(this, object, ...args);
        if (object === mesh && !programs.length) {
          for (const p of this.properties.get(material).programs.values()) {
            const index = programs.length;
            const ready = p.isReady;
            programs.push({p, ready});
            p.isReady = () => index < allowed && ready.call(p);
          }
        }
        return result;
      };
      try {
        Render.prepareDetail(mesh);
        frame(16);
        const held = mesh.layers.mask === 0 && mesh.visible && mesh.parent === scene;
        for (let i = 0; i < 30; i++) frame(16);
        allowed = 1;
        for (let i = 0; i < 15; i++) {
          frame(16);
          await new Promise(resolve => setTimeout(resolve, 2));
        }
        const waitingForBoth = mesh.layers.mask === 0;
        allowed = 2;
        for (let i = 0; i < 100 && !mesh.layers.mask; i++) {
          frame(16);
          await new Promise(resolve => setTimeout(resolve, 2));
        }
        return {parallel:true, held, waitingForBoth, variants:programs.length, layer:mesh.layers.mask};
      } finally {
        renderer.compile = compile;
        for (const {p, ready} of programs) p.isReady = ready;
        scene.remove(mesh); mesh.geometry.dispose(); material.dispose();
      }
    });
    if (detail.parallel) assert.deepEqual(detail, {parallel:true, held:true, waitingForBoth:true, variants:2, layer:1});
    else assert.deepEqual(detail.masks, [[1,0,0], [1,1,0], [1,1,1]]);
    if (detail.parallel) {
      const submitted = await page.evaluate(() => {
        const {renderer, B} = __g, original = renderer.compile;
        const geometry = new THREE.BoxGeometry();
        const materials = Array.from({length:3}, () => new THREE.MeshStandardMaterial());
        const slots = [materials[0], materials[1], materials[0]];
        const mesh = new THREE.InstancedMesh(geometry, slots, 1);
        const building = {mesh, c:[0,0]};
        B.push(building);
        const batches = [];
        renderer.compile = function(object, ...args) {
          const batch = [];
          object.traverse(candidate => {
            if (candidate.geometry === geometry) {
              const index = materials.indexOf(candidate.material);
              batch.push(index);
              if (!candidate.isInstancedMesh || mesh.material !== slots) throw Error('changed live facade');
            }
          });
          if (batch.length) batches.push(batch);
          return original.call(this, object, ...args);
        };
        try {
          for (let i = 0; i < 40; i++) {
            frame(16);
            if (batches.length === 1) slots[1] = materials[2];
          }
          return batches;
        } finally {
          renderer.compile = original;
          B.splice(B.indexOf(building), 1);
          for (const m of materials) m.dispose();
          mesh.dispose(); geometry.dispose();
        }
      });
      assert.deepEqual(submitted, [[0], [2]], 'warm one current material per frame, skipping shared and replaced slots');
    }
    const replacement = await page.evaluate(async () => {
      const {renderer} = __g;
      const materials = [new THREE.MeshStandardMaterial(), new THREE.MeshLambertMaterial()];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(), materials);
      let callbacks = 0, reflected = 0;
      const accepted = Render.prepareDetail(mesh, {keepVisible:true, onReady(){
        callbacks++;
        // Both programs must exist on the real materials before publishing.
        reflected = materials.filter(m => renderer.properties.get(m).currentProgram?.isReady()).length;
      }});
      for (let i = 0; accepted && !callbacks && i < 150; i++) {
        frame(16);
        await new Promise(resolve => setTimeout(resolve, 2));
      }
      mesh.geometry.dispose();
      for (const m of materials) m.dispose();
      return {accepted, callbacks, reflected};
    });
    assert.deepEqual(replacement, detail.parallel
      ? {accepted:true, callbacks:1, reflected:2}
      : {accepted:false, callbacks:0, reflected:0});
  }
  const {low,mid,manual,auto} = await page.evaluate(() => {
    GFX.set('auto');
    GFX.gov.set(2, 'test'); const low = snapshot();
    GFX.gov.set(3, 'test'); const mid = snapshot();
    GFX.set('low'); const manual = snapshot();
    GFX.set('auto');
    return {low, mid, manual, auto:snapshot()};
  });
  assert.equal(low.tier, 'low');
  assert.equal(mid.tier, 'mid');
  assert.equal(low.type, mid.type);
  assert.equal(low.version, mid.version);
  assert.equal(low.snow, mid.snow);
  assert.equal(manual.type, 1); // THREE.PCFShadowMap
  assert.equal(auto.type, mobile ? 1 : 2);
  if (!mobile) {
    const result = await page.evaluate(async () => {
      const r = __g.renderer, draw = r.renderBufferDirect;
      async function runUntil(done) {
        for (let i = 0; i < 500 && !done(); i++) {
          for (let j = 0; j < 4; j++) frame(16);
          await new Promise(resolve=>setTimeout(resolve, 2));
        }
      }
      // A cancelled promotion must release its draw hook even if a link is still pending.
      const compile = r.compile;
      const held = new Map();
      r.compile = function(object, ...args) {
        const materials = compile.call(this, object, ...args);
        if (r.getRenderTarget()?.width === 1) for (const m of materials) {
          const p = r.properties.get(m).currentProgram;
          if (!held.has(p)) { held.set(p, p.isReady); p.isReady = ()=>false; }
        }
        return materials;
      };
      await runUntil(()=>held.size > 0);
      for (let i = 0; i < 50; i++) frame(100);
      const cancelled = GFX.tier === 'low' && r.renderBufferDirect === draw;
      for (const [p, ready] of held) p.isReady = ready;
      r.compile = compile;
      GFX.set('auto');
      await runUntil(()=>GFX.tier === 'high');
      const promoted = GFX.tier === 'high' && GFX.stats().post && r.renderBufferDirect === draw && GFX.stats().errors === 0;
      GFX.set('mid');
      GFX.set('auto');
      let injected = false;
      r.compile = function(...args) {
        if (!injected && r.getRenderTarget()?.width === 1) {
          injected = true;
          throw Error('injected tier warmup failure');
        }
        return compile.apply(this, args);
      };
      await runUntil(()=>injected);
      frame(16);
      return {cancelled, promoted, injected, tier:GFX.tier, restored:r.renderBufferDirect === draw, errors:GFX.stats().errors};
    });
    assert.deepEqual(result, {cancelled:true, promoted:true, injected:true, tier:'mid', restored:true, errors:1});
  }
  // Paint uses the pavement photograph as its grain. A periodic reflection
  // scan must leave its shader alone while real Lambert pavement reflects.
  await page.evaluate(() => {
    const photo = document.createElement('canvas');
    photo.width = photo.height = 1;
    photo.src = 'tex/asphalt.jpg';
    const map = new THREE.CanvasTexture(photo);
    const surface = new THREE.MeshLambertMaterial({map}), paint = surface.clone();
    for (const m of [surface, paint]) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(), m);
      mesh.visible = false; __g.scene.add(mesh);
    }
    Render.prepareRoadMaterial(surface, true);
    window.roadPair = {surface, paint};
    for (let i = 0; i < 22; i++) frame(100);
  });
  await page.waitForFunction(()=>GFX.stats().refl > 0);
  assert.equal(await page.evaluate(()=>roadPair.surface.envMap === Render.envCube && roadPair.paint.envMap === null), true);
  if (!mobile) await checkContextRecovery(page);
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME,
    args:['--use-gl=angle', `--use-angle=${process.env.ANGLE || 'swiftshader'}`, '--enable-unsafe-swiftshader']});
  try {
    await check(browser, false);
    await check(browser, true);
    console.log('Quality tiers and staged HDR passed on desktop/mobile viewports. WebGL context loss and recovery passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
