// node tests/run.js tests/studiotest.js
// Tap a prop above the horizon, not its floor tile. Check capture, playback
// of distinct lighting states, the eight-frame limit and undo after a lift.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await browser.newPage({viewport:{width:390,height:820},deviceScaleFactor:.7,isMobile:true,hasTouch:true});
    p.setDefaultTimeout(90000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.goto(process.argv[2]+"?interior=74&lang=en&gfx=low&server=off");
    const wait=room=>p.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().calls>0,room);
    const use=key=>p.evaluate(k=>{Rooms.use(k);return document.getElementById("rmNote").textContent;},key);
    await wait("gw-studio");
    assert.equal(await p.evaluate(()=>!!window.__g),false);
    await p.touchscreen.tap(195,350);
    await p.waitForFunction(()=>Rooms.state().avatar.z===.39);
    await p.touchscreen.tap(195,350);
    assert.match(await p.locator("#rmNote").textContent(),/1 \/ 8/);
    assert.match(await use("left"),/Sunset/);
    await p.locator("#rmUse").tap();
    assert.match(await p.locator("#rmNote").textContent(),/2 \/ 8/);
    await use("lift");
    await wait("gw-woosuk");
    assert.match(await use("stage"),/My sequence/);
    const first=await use("right"),second=await use("right");
    assert.deepEqual([first,second].sort(),["1 / 2  Sunlight","2 / 2  Sunset"]);
    assert.match(await use("left"),/4 fps/);
    await use("lift");
    await wait("gw-studio");
    for(let i=3;i<=8;i++)assert.ok((await use("stage")).startsWith(i+" / 8"));
    assert.match(await use("stage"),/Eight frames/);
    assert.match(await use("right"),/7 \/ 8/);
    assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource")
      .filter(r=>new URL(r.name).pathname.endsWith("/room-studio.js")).length),1);
    assert.deepEqual(errors,[]);
    console.log("PASS: 74 touch targets, stop motion, light order, speed, undo and lift");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
