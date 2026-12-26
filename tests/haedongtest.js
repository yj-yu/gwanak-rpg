// node tests/run.js tests/haedongtest.js [screenshot-directory]
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:390,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:.78});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
    p.setDefaultTimeout(90000);
    async function check(id){
      await p.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().resident&&Rooms.state().calls>0,id);
      const {state,route}=await p.evaluate(()=>({state:Rooms.state(),route:Rooms.check()}));
      assert.ok(!route.spawnBlocked&&!route.unreachable.length);
      assert.ok(state.calls<60,"few draw calls, "+state.calls);// 되풀이하는 것은 부품 묶음 하나로 그린다
      const dir=process.argv[3];
      if(dir&&dir!=="."){
        fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,id+".png")});
      }
    }
    const use=id=>p.evaluate(id=>{
      if(!Rooms.use(id))throw Error(id);
      return document.getElementById("rmNote").textContent;
    },id);
    await p.goto(process.argv[2]+"?interior=303&floor=3&gfx=low&lang=en&server=off");
    await check("gw-council");
    assert.match(await use("shape"),/Knot.*Ocean/);
    assert.match(await use("color"),/Knot.*Sunset/);
    await use("lift");await check("gw-haedong");
    assert.match(await use("wave"),/Wave.*Ocean/,"unpublished edits stay in the preview");
    await use("seats");
    await p.waitForFunction(()=>document.getElementById("rmUse").textContent.includes("Stand up"));
    await p.locator("#rmUse").tap();
    await use("lift");await check("gw-council");
    assert.match(await use("send"),/2F.*Knot.*Sunset/);
    await use("shape");await use("lift");await check("gw-haedong");
    assert.match(await use("wave"),/Knot.*Sunset/,"the published snapshot is independent of later edits");
    assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-haedong.js")).length),1);
    assert.deepEqual(errors,[]);console.log("PASS Haedong exhibition, preview, terraces and round trip");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
