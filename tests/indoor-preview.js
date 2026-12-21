// node tests/run.js tests/indoor-preview.js
// Cold link, no world/role/server, then a real round trip and the exit URL.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(120000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
    const url=new URL(process.argv[2]);
    url.search="?interior=62-1&floor=2&server=off&gfx=low";
    const exit=new URL(url);
    exit.searchParams.delete("interior");exit.searchParams.delete("floor");
    // Keep the test independent of the full boot duration.
    await page.route(exit.href,r=>r.fulfill({contentType:"text/html",body:"<body id=returned></body>"}));
    await page.addInitScript(()=>{
      if(!location.search.includes("interior="))return;
      if(!localStorage.getItem("etaverse.avatar.v1")){
        localStorage.setItem("etaverse.avatar.v1",JSON.stringify({colors:{top:"#35845a"}}));
        localStorage.setItem("gwanak.rpg.v2.1","untouched");
      }
    });
    const start=Date.now();
    await page.goto(url.href,{waitUntil:"commit"});
    await page.waitForFunction(()=>window.RoomPreview&&window.Rooms?.state().calls>0);
    console.log("Navigation to rendered room (ms)",Date.now()-start);
    const state=await page.evaluate(()=>({
      world:!!(window.__g||window.__rpg||window.RPGSave),
      files:performance.getEntriesByType("resource").map(r=>new URL(r.name).pathname),
      room:Rooms.state().room,check:Rooms.check()
    }));
    assert.equal(state.room,"gw-studygarden");
    assert.ok(!state.world&&!state.check.spawnBlocked&&!state.check.unreachable.length);
    assert.ok(!state.files.some(f=>/campus\.json|terrain\/|room-kwanjeong|net\.js/.test(f)));
    await page.waitForFunction(()=>Rooms.state().resident);
    // A retired outfit must not reappear via an indoor-only link. A newly saved one must load.
    await page.waitForFunction(()=>window.CampusAvatar?.status==="ready");
    assert.notEqual(await page.evaluate(()=>CampusAvatar.profile.colors.top),"#35845a");
    await page.evaluate(()=>localStorage.setItem("gwanak.avatar.koop.v2",JSON.stringify({colors:{top:"#b74d51"}})));
    await page.reload({waitUntil:"commit"});
    await page.waitForFunction(()=>window.RoomPreview&&window.Rooms?.state().resident&&window.CampusAvatar?.status==="ready");
    assert.equal(await page.evaluate(()=>CampusAvatar.profile.colors.top),"#b74d51");
    const entry=await page.evaluate(()=>Rooms.state().avatar);
    const pad=await page.locator("#rmStick").boundingBox();
    await page.mouse.move(pad.x+pad.width/2,pad.y+pad.height*.17);
    await page.mouse.down();
    await page.waitForFunction(x=>Rooms.state().avatar.x<x-.17,entry.x);
    await page.mouse.up();
    await page.locator("#rmView").tap();
    await page.waitForFunction(()=>Rooms.state().actor);
    assert.ok(await page.evaluate(()=>Rooms.use("talk")&&Rooms.use("lift")));
    await page.waitForFunction(()=>Rooms.state().room==="gw-kwanjeong"&&Rooms.state().calls>0);
    assert.ok(await page.evaluate(()=>Rooms.use("note")&&Rooms.use("lift")));
    await page.waitForFunction(()=>Rooms.state().room==="gw-studygarden");
    assert.equal(await page.evaluate(()=>localStorage.getItem("gwanak.rpg.v2.1")),"untouched");
    assert.equal(await page.evaluate(()=>localStorage.getItem("etaverse.avatar.v1")),JSON.stringify({colors:{top:"#35845a"}}));
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("gwanak.avatar.koop.v2")).colors.top),"#b74d51");
    await page.locator("#rmExit").tap();
    await page.waitForSelector("#returned",{state:"attached"});
    assert.equal(page.url(),exit.href);
    assert.deepEqual(errors,[]);
    console.log("PASS: isolated startup, movement, avatar, transfer, storage, exit");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
