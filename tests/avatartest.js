// 사람 캐릭터(campus-avatar.js + koop/) 브라우저 검사: 플레이어 몸, 걷기 동작, NPC 몸, 꾸미기 창, 함께하기 토큰
// 실행: node tests/run.js tests/avatartest.js <출력폴더>   (MOBILE=1 이면 휴대폰 화면)
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/index.html';
const OUT = process.argv[3] || '.';
const results = [];
const ok = (n, c, i = '') => results.push([c ? 'PASS' : 'FAIL', n, i]);
(async () => {
  let b;
  try {
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const mobile = !!process.env.MOBILE;
    const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' } : { viewport: { width: 1280, height: 800 } });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack||'').split('\n').slice(0,4).join(' < ')));
    p.on('console', m => { if (/KOOP|CampusAvatar/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.goto(URL + '?role=skip&server=off', { waitUntil: 'commit' });
    await p.waitForFunction(() => window.__g && window.CampusAvatar && CampusAvatar.status !== 'loading' && document.getElementById('loading')?.hidden, null, { timeout: 240000 });
    await p.evaluate(() => { __g.closeCard?.(); try { GameMenu.hideTitle?.(); GameMenu.resume?.(); } catch (e) {} });
    await p.waitForTimeout(4000);
    const boot = await p.evaluate(() => ({ status: CampusAvatar.status, error: CampusAvatar.error, attached: CampusAvatar.attached, clip: CampusAvatar.clip,
      host: !!__g.P.obj.getObjectByName('koop-player'), token: CampusAvatar.netLook(), oldModel: __g.P.obj.userData.model?.visible }));
    ok('KO-OP 아바타 준비', boot.status === 'ready', JSON.stringify(boot));
    ok('플레이어 몸이 붙음', boot.host && boot.attached);
    ok('옛 인형 숨김', boot.oldModel !== true);
    ok('함께하기 토큰 16자', !!boot.token && /^[vw][0-9a-z]{15}$/.test(boot.token.av1), JSON.stringify(boot.token));
    ok('토큰을 다시 풀 수 있음', await p.evaluate(t => !!CampusAvatar.decode(t), boot.token?.av1));
    await p.screenshot({ path: OUT + '/avatar-stand.png' });
    await p.keyboard.down('w'); await p.waitForTimeout(1500);
    const walkClip = await p.evaluate(() => CampusAvatar.clip);
    await p.keyboard.up('w');
    ok('걸으면 걷기 동작', /walk|run/i.test(String(walkClip)), String(walkClip));
    await p.waitForTimeout(6000);
    const crowd = await p.evaluate(() => CampusAvatar.dressed.length);
    ok('주변 사람 몸 입힘', crowd > 0, String(crowd));
    await p.waitForFunction(() => window.Crowd?.ready, null, { timeout: 60000 }).catch(() => {});
    const cs = await p.evaluate(() => { const s = Crowd.stats?.() || {}; const m = __g.scene.getObjectByName('crowd'); return { ready: Crowd.ready, drawn: s.drawn, kd: !!m?.geometry?.attributes?.aKc, depth: !!m?.customDepthMaterial }; });
    ok('먼 군중도 KO-OP 몸', cs.ready && cs.kd && cs.depth, JSON.stringify(cs));
    await p.evaluate(() => { __g.camPitch = 0.25; __g.camDist = 40; });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: OUT + '/crowd-far.png' });
    await p.evaluate(() => { __g.camDist = 9; });
    await p.evaluate(() => CampusAvatar.open());
    await p.waitForFunction(() => CampusAvatar.isOpen && document.querySelector('#avatar-wardrobe .aw-scroll')?.children.length > 0, null, { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(1500);
    ok('꾸미기 창 열림', await p.evaluate(() => CampusAvatar.isOpen));
    await p.screenshot({ path: OUT + '/avatar-wardrobe.png' });
    await p.evaluate(() => CampusAvatar.close());
    await p.waitForTimeout(500);
    ok('꾸미기 창 닫힘', !(await p.evaluate(() => CampusAvatar.isOpen)));
    const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); }));
    ok('프레임 기록(소프트웨어 GL, 참고값)', true, fps.toFixed(1) + 'fps');
    ok('페이지 오류 없음', !errs.some(e => e.startsWith('pageerror')), errs.join(' | ').slice(0, 800));
  } catch (e) { ok('실행', false, String(e && e.stack || e)); }
  finally {
    await b?.close();
    for (const [s, n, i] of results) console.log(s, n, i);
    process.exitCode = results.some(r => r[0] === 'FAIL') ? 1 : 0;
  }
})();
