// node tests/run.js tests/lookouttest.js
// Start upstairs without the campus. Walk through the tea room doors using
// the mobile controls, then check that the other floors reuse the module.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
  const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:390,height:820},deviceScaleFactor:.75,isMobile:true,hasTouch:true});
    p.setDefaultTimeout(100000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.goto(process.argv[2]+"?interior=75-1&floor=5&server=off&lang=en&gfx=low");
    const wait=id=>p.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().calls>0,id);
    await wait("gw-duremidam");
    assert.equal(await p.evaluate(()=>!!window.__g),false);
    const use=()=>p.locator("#rmUse").tap();
    async function walk(id,x,z){
      await p.locator("#rmAngles").tap();
      await p.locator('[data-cam="'+id+'"]').tap();
      await p.waitForFunction(([x,z])=>{
        const a=Rooms.state().avatar;
        return Math.hypot(a.x-x,a.z-z)<.13;
      },[x,z]);
      await use();
    }
    const note=()=>p.locator("#rmNote").textContent();
    await walk("pick",-5,.46);
    assert.match(await note(),/Green tea/);
    await use();
    assert.match(await note(),/Omija tea/);
    await walk("taste",4,-2.91);
    assert.match(await note(),/Omija tea.*1\/3/);
    await use();
    assert.match(await note(),/1\/3/);
    for(const [key,room] of [["lift1","gw-foodcourt"],["lift0","gw-lookout"],["lift1","gw-duremidam"]]){
      await p.evaluate(k=>Rooms.use(k),key);
      await wait(room);
      const state=await p.evaluate(()=>Rooms.state());
      assert.ok(state.calls<160&&state.saved>0);
    }
    await p.evaluate(()=>Rooms.use("taste"));
    assert.match(await note(),/Omija tea.*1\/3/);
    assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource")
      .filter(r=>new URL(r.name).pathname.endsWith("/room-lookout.js")).length),1);
    assert.deepEqual(errors,[]);
    console.log("PASS: upper entry, touch walking, tasting once, lift loop, lazy loading");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
