// node tests/run.js tests/pooltest.js
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
  const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:390,height:820},deviceScaleFactor:.8,isMobile:true,hasTouch:true});
    p.setDefaultTimeout(110000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
    const room=id=>p.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().calls>0,id);
    const go=async(id,z)=>{
      await p.locator("#rmAngles").tap();
      await p.locator('[data-cam="'+id+'"]').tap();
      await p.waitForFunction(z=>Rooms.state().avatar.z===z,z);
    };
    const act=()=>p.locator("#rmUse").tap();
    const label=text=>p.waitForFunction(text=>document.getElementById("rmUse").textContent.includes(text),text);
    const note=()=>p.locator("#rmNote").textContent();
    await p.goto(process.argv[2]+"?interior=71-2&lang=en&server=off&gfx=low");
    await room("gw-pool");
    assert.deepEqual(await p.evaluate(()=>Rooms.check().unreachable),[]);
    await go("lane",15.04);await label("Start 25 m");await act();await label("Stroke");
    // Interrupt with the virtual stick. No partial time should be recorded.
    const pad=await p.locator("#rmStick").boundingBox();
    await p.mouse.move(pad.x+pad.width/2,pad.y+pad.height*.84);
    await p.mouse.down();
    await p.waitForFunction(()=>Rooms.state().avatar.z>15.12);
    await p.mouse.up();
    await p.evaluate(()=>Rooms.use("record"));
    assert.match(await note(),/Finish lane 5/);
    await go("settings",17);await label("Change target");await act();assert.match(await note(),/15 s/);
    await go("lane",15.04);await label("Start 25 m");await act();await label("Stroke");
    await act();
    const calls=await p.evaluate(()=>Rooms.state().calls);
    assert.ok(calls>0&&calls<160);
    await label("Back to deck");
    const last=(await note()).match(/\d+\.\d+ s/)[0];
    await act();
    await go("splits",-13.85);await label("Split times");await act();
    const halves=(await note()).match(/\d+\.\d+/g).map(Number);
    assert.equal(halves.length,2);
    assert.ok(Math.abs(halves[0]+halves[1]-parseFloat(last))<.011);
    await go("lift",18.99);await label("4F");await act();await room("gw-poolview");
    await go("lane",15.88);await label("Replay swim");await act();await label("Pause");
    await p.keyboard.press("e");await label("Resume");
    await act();await label("Pause");await p.keyboard.press("v");await label("Replay swim");
    assert.equal(await p.evaluate(()=>Rooms.state().avatar.z),15.88);
    await p.evaluate(()=>Rooms.use("record"));assert.ok((await note()).includes(last));
    await p.evaluate(()=>Rooms.use("lift"));await room("gw-pool");
    assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("/room-pool.js")).length),1);
    assert.deepEqual(errors,[]);
    console.log("PASS pool, splits, replay, return",last,halves,"draw calls",calls);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
