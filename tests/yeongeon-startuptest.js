// Run with node tests/run.js tests/yeongeon-startuptest.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const entry = new URL(process.argv[2]);
    const shuttle = new URL('shuttle.js', entry);
    const regionRequests = [];
    let sawShuttle = false;

    // Record attempts before navigation, including preloads and failed responses.
    context.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === shuttle.origin && url.pathname === shuttle.pathname) sawShuttle = true;
      if (/(?:^|\/)regions\/yeongeon(?:\/|$)/i.test(url.pathname)) regionRequests.push(url.pathname);
    });

    await page.goto(entry.href, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__g && document.querySelector('#loading')?.hidden,
      null, { timeout: 300000 });
    // Include deferred work immediately following the first playable screen.
    await page.waitForTimeout(10000);

    assert.ok(sawShuttle, 'Expected to observe the Gwanak shuttle script during startup');
    assert.deepEqual(regionRequests, [], 'Unexpected Yeongeon requests during Gwanak startup');
    console.log('PASS Gwanak startup observed shuttle.js and zero Yeongeon requests');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
