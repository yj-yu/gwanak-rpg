// Replay a gate camera turn and a Kia Ray drive. PROFILE_ROOT selects the checkout to serve.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require('playwright');
const { startServer, browserOptions, outputDirectory, writeJSON, revision } = require('./common.cjs');

const root = path.resolve(process.env.PROFILE_ROOT || path.join(__dirname, '../..'));
const out = outputDirectory();
const detail = process.argv.includes('--detail');
const defaultPower = process.argv.includes('--default-power');

function instrument(html) {
  const marks = [
    ['function frame(now){', 'const sample=window.driveSamples && {raf:now,start:performance.now()};'],
    ['HK("frame",rdt,dt);', 'if(sample)sample.simEnd=performance.now();'],
    ['lastRainDt=rdt;lighting();', 'if(sample)sample.renderStart=performance.now();'],
    ['lighting();renderer.render(scene,camera);', 'if(sample){sample.renderEnd=performance.now();sample.calls=renderer.info.render.calls;sample.triangles=renderer.info.render.triangles;}'],
    ['  requestAnimationFrame(frame);', 'if(sample){sample.end=performance.now();window.driveSamples.push(sample);}']
  ];
  // Work backwards so adjacent markers still match the original source.
  for (const [needle, extra] of marks.reverse()) {
    if (html.split(needle).length !== 2) throw Error('Game loop changed at ' + needle);
    html = html.replace(needle, needle + extra);
  }
  return html;
}

function seededRandom() {
  let seed = 1231291;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

async function sampleStage(turn) {
  const g = window.__g, fromX = g.P.x, fromZ = g.P.z, yaw = g.camYaw;
  const intervals = [], lights = new Set();
  let peakSpeed = 0, start, last;
  await new Promise(resolve => requestAnimationFrame(function step(now) {
    if (start === undefined) start = now;
    else intervals.push(now - last);
    if (turn) g.camYaw = yaw + .95 * Math.sin((now - start) / 650);
    lights.add(CarLights.stats().cars);
    peakSpeed = Math.max(peakSpeed, Math.abs(Vehicles._D.v || 0));
    last = now;
    if (now - start >= 4200) resolve(); else requestAnimationFrame(step);
  }));
  const sorted = intervals.slice().sort((a,b) => a-b);
  const q = f => +sorted[Math.ceil(sorted.length*f)-1].toFixed(2);
  return {
    intervals, frames: sorted.length, p50: q(.5), p95: q(.95), p99: q(.99), max: q(1),
    over25: sorted.filter(ms => ms > 25).length, over42: sorted.filter(ms => ms > 42).length,
    meters: Math.hypot(g.P.x - fromX, g.P.z - fromZ), peakSpeed, lights: [...lights].sort((a,b)=>a-b),
    queue: BuildQueue.pending
  };
}

async function main() {
  const site = await startServer(root);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gwanak-drive-'));
  let context;
  try {
    // Chrome on battery can cap even an empty page at 30 Hz. Isolate the benchmark
    // in a fresh temporary profile and record its empty-page cadence for each run.
    if (!defaultPower) {
      const state = { performance_tuning: { battery_saver_mode: { state: 0 } } };
      fs.writeFileSync(path.join(profile, 'Local State'), JSON.stringify(state));
    }
    context = await chromium.launchPersistentContext(profile, {
      ...browserOptions({ runtime: true }),
      viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, serviceWorkers: 'block'
    });
    const page = await context.newPage();
    const emptyFrameMs = await page.evaluate(async () => {
      const times = [];
      await new Promise(resolve => requestAnimationFrame(function tick(t) {
        times.push(t);
        if (times.length === 32) resolve();
        else requestAnimationFrame(tick);
      }));
      const gaps = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
      return +gaps[Math.floor(gaps.length / 2)].toFixed(2);
    });
    await page.route(/https?:\/\/(?!127\.0\.0\.1:)/, req => req.abort());
    if (detail) {
      const html = instrument(fs.readFileSync(path.join(root,'index.html'),'utf8'));
      await page.route(/\/index\.html\?/, req => req.fulfill({contentType:'text/html',body:html}));
    }
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:3});
    await page.addInitScript(seededRandom);
    await page.goto(site.origin+'/index.html?mode=single&role=student&server=off&gfx=mid&tut=0&sw=0',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__rpg?.started && window.CarLights?.ready && window.Roads?.ready &&
      window.Vehicles?.CAT && window.ASSETS?.traffic?.length && document.querySelector('#loading')?.hidden,null,{timeout:180000});
    await page.evaluate(()=>{
      const g=__g;
      GameMenu.hideTitle(); GameMenu.close(); g.closeCard(); g.setSpeed(1); g.t=g.dayIdx()*1440 + 1320;
      g.P.x=g.GATE[0]+10; g.P.z=g.GATE[1]+15; g.P.mt=null; g.P.route=[]; g.camYaw=.327;
    });
    await page.waitForFunction(()=>BuildQueue.pending===0 && IdleMods.done.length===IdleMods.list.length,null,{timeout:180000});
    await page.waitForTimeout(1500);
    const gate = await page.evaluate(sampleStage,true);
    await page.evaluate(()=>{
      const g=__g;
      g.closeCard(); g.P.x=g.GATE[0]+10; g.P.z=g.GATE[1]+15;
      Balance.pass(()=>g.P.pay=2500000); Vehicles.buy('ray');
      if (!Vehicles.summon('ray')) throw Error('Ray did not mount');
      g.closeCard();
    });
    await page.waitForFunction(()=>Vehicles.driving() && !VehicleEntry.boarding(__g.P.obj),null,{timeout:20000});
    if (detail) await page.evaluate(()=>{ window.driveSamples=[]; });
    await page.keyboard.down('w');
    let drive;
    try { drive = await page.evaluate(sampleStage,false); }
    finally { await page.keyboard.up('w'); }
    const samples = detail ? await page.evaluate(()=>window.driveSamples) : undefined;
    const renderer = await page.evaluate(()=>{
      const gl=__g.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
      return ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    });
    if (errors.length || drive.meters < 45 || !gate.lights.some(n => n > 0) || !drive.lights.some(n => n > 0)) {
      throw Error(JSON.stringify({ errors, meters: drive.meters, gateLights: gate.lights, driveLights: drive.lights }));
    }
    writeJSON(out,detail?'driving-detail.json':'driving.json',{revision:revision(root),renderer,defaultPower,emptyFrameMs,gate,drive,samples});
    console.log(JSON.stringify({emptyFrameMs,frames:drive.frames,meters:drive.meters,p95:drive.p95,p99:drive.p99,over25:drive.over25}));
  } finally {
    try { if (context) await context.close(); }
    finally {
      fs.rmSync(profile, { recursive: true, force: true });
      await site.close();
    }
  }
}
main().catch(error=>{ console.error(error);process.exitCode=1; });
