// node tests/run.js tests/titlestest.js <output-dir>
// Fresh solo profile. Exercise the current wardrobe, title badge and job notebook.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try {
    const touch = process.env.TITLE_TOUCH === "1";
    const p = await browser.newPage(touch
      ? {viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true}
      : {viewport:{width:960,height:720}});
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    p.setDefaultTimeout(120000);
    const shot = name => p.screenshot({path:path.join(process.argv[3] || ".", name + ".png")});
    const press = target => touch ? target.tap() : target.click();
    const click = s => press(p.locator(s).first());
    const badge = () => p.evaluate(() => {
      const tag = __g.P.obj.children.find(c => c.userData.ttTag);
      const v = tag?.children.find(k => k.userData.tt)?.position.y;
      return [document.querySelector("#ttp [data-pos].on")?.dataset.pos, Math.sign(v), Titles.posOf(CampusAvatar.netLook())];
    });
    const scores = () => p.evaluate(() => ["outfit","rnd","cos"].map(k => Titles.value(k)));
    const closed = () => p.waitForFunction(() => !CampusAvatar.isOpen);
    const opened = () => p.waitForFunction(() => CampusAvatar.isOpen && document.querySelector(".aw-cover") &&
      document.querySelector("#card").hidden && document.querySelector("#ttp").hidden);

    await p.goto(process.argv[2]+"?server=off&role=student&tut=0&gfx=low",{waitUntil:"commit"});
    await p.waitForFunction(() => window.__rpg?.started && window.Titles && window.RPGX?._story?.S &&
      window.Vitals && window.JobQuests?.D && document.querySelector("#loading")?.hidden &&
      window.CampusAvatar?.attached, null, {timeout:300000});
    const earned = await p.evaluate(() => {
      __g.closeCard();
      window.GameMenu?.hideTitle?.();
      window.GameMenu?.close?.();
      __rpg.cnt.meals = 30;
      Titles.check();
      Titles.setTitle(Titles.name("meal30"));
      return Titles.count() >= 80 && Titles.has("meal30") && !!document.querySelector("#tt-pop .tt-card");
    });
    assert(earned, "meal title and award panel");
    await shot("titles-pop");
    await p.evaluate(() => Titles.open());
    assert(await p.locator("#ttp .it").count() >= 80);
    assert.deepEqual(await badge(), ["u",1,"u"]);
    await click('#ttp [data-pos="d"]');
    assert.deepEqual(await badge(), ["d",-1,"d"], "both local and shared badge below name");
    const layout = await p.evaluate(() => {
      const rect = el => el.getBoundingClientRect();
      const panel = document.querySelector("#ttp");
      const [up, down] = [...panel.querySelectorAll("[data-pos]")].map(rect);
      const overflow = [...panel.querySelectorAll(".it")].some(item =>
        [...item.children].some(el => rect(el).bottom > rect(item).bottom + 1));
      return {overflow, split:Math.abs(up.y-down.y)>1, outside:rect(panel).bottom>innerHeight+1};
    });
    assert.deepEqual(layout, {overflow:false,split:false,outside:false});
    await shot("titles-panel");
    await click('#ttp [data-a="wardrobe"]');
    await opened();
    const initial = await scores();
    await click('.aw-cover[aria-pressed="false"]');
    await shot("titles-wardrobe");
    await click("#aw-ok");
    await closed();
    const saved = await scores();
    assert.deepEqual(saved, [initial[0]+1,initial[1],4]);
    const token = await p.evaluate(() => CampusAvatar.netLook().av1);
    assert.match(token,/^[a-z0-9]{2,16}$/);
    assert(await p.evaluate(t => !!CampusAvatar.decode(t),token));
    console.log("PASS title and saved wardrobe",saved);

    await p.evaluate(() => JobQuests.open());
    await press(p.locator("#cacts button").filter({hasText:/옷장|Wardrobe/}));
    await opened();
    await click(".aw-genb");
    await click("#aw-cancel");
    await closed();
    assert.deepEqual(await scores(), [saved[0],saved[1]+1,saved[2]], "random click only, no outfit for cancel");
    await p.waitForFunction(t => CampusAvatar.netLook()?.av1 === t,token);
    await p.evaluate(() => Vitals.sheet());
    await press(p.locator("#cacts button").filter({hasText:/꾸미기|Outfit/}));
    await opened();
    await p.keyboard.press("Escape");
    await closed();
    assert.deepEqual(await scores(), [saved[0],saved[1]+1,saved[2]], "unchanged close");
    await p.evaluate(() => Titles.open());
    assert.deepEqual(await badge(), ["d",-1,"d"]);
    await click('#ttp [data-pos="u"]');
    assert.deepEqual(await badge(), ["u",1,"u"]);
    await click('#ttp footer [data-a="close"]');
    assert.deepEqual(errors,[]);
    assert(await p.evaluate(() => !__g.renderer.info.programs.some(x=>x.diagnostics?.runnable===false)));
    console.log("PASS job notebook and character sheet, cancel, title positioning and outfit counters");
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
