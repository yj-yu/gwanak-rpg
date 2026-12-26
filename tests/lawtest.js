// node tests/run.js tests/lawtest.js [screenshots]   Set LAW_PC=1 for desktop.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const mobile=!process.env.LAW_PC,dir=process.argv[3];
    const capture=dir&&dir!==".";
    const p=await browser.newPage(mobile?{viewport:{width:390,height:820},deviceScaleFactor:capture?1:.5,isMobile:true,hasTouch:true}:
      {viewport:{width:1240,height:760},deviceScaleFactor:capture?.75:.45});
    const errors=[];
    p.setDefaultTimeout(120000);
    p.on("pageerror",e=>{console.log(e.message);errors.push(e.message);});
    p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text())){console.log(m.text());errors.push(m.text());}});
    const wait=async id=>{
      await p.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().calls>0&&Rooms.state().resident,id);
      const ck=await p.evaluate(()=>Rooms.check());
      assert.ok(!ck.spawnBlocked);assert.deepEqual(ck.unreachable,[]);
    };
    async function shot(name){
      const calls=await p.evaluate(()=>Rooms.state().calls);
      console.log(name,calls);assert.ok(calls>0&&calls<145);
      if(capture){
        fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,name+".png")});
      }
    }
    const go=async(i,id,x,z)=>{
      if(mobile){await p.locator("#rmAngles").tap();await p.locator('[data-cam="'+id+'"]').tap();}
      else await p.keyboard.press(String(i));
      await p.waitForFunction(([x,z])=>{const a=Rooms.state().avatar;return a.x===x&&a.z===z;},[x,z]);
      await p.waitForTimeout(280);
    };
    const act=()=>mobile?p.locator("#rmUse").tap():p.keyboard.press("e");
    const note=()=>p.locator("#rmNote").textContent();
    const use=id=>p.evaluate(id=>Rooms.use(id),id);
    // Optional screenshots exercise real guided walks. Keep the default
    // integration check fast on software renderers.
    const visit=async(i,id,x,z)=>{
      if(capture){await go(i,id,x,z);await act();}
      else assert(await use(id));
    };
    const url=process.argv[2]+"?interior=72&server=off"+(mobile?"&gfx=low&lang=en":"&gfx=high");
    await p.goto(url);await wait("gw-law");await shot("arrival");
    await visit(2,"B",0,.64);assert.match(await note(),/C-07/);await shot("cover");
    await visit(4,"lift",5.7,6.06);await wait("gw-lawstacks");await shot("landing");
    assert(await use("read"));assert.match(await note(),/C-07/);
    assert(await use("A"));assert.match(await note(),/C-07/);
    await visit(3,"C",2.88,-4.2);assert.match(await note(),/C-07/);await shot("stacks");
    await visit(4,"read",0,2.45);assert.match(await note(),/1\/3/);await shot("read");
    assert(await use("read"));assert.match(await note(),/1\/3/);
    assert(await use("lift"));await wait("gw-law");
    if(capture){await go(2,"B",0,.64);await shot("sealed");}
    for(const [choice,key,progress] of [["A","B",2],["C","A",3]]){
      assert(await use(choice));assert(await use("lift"));await wait("gw-lawstacks");
      assert(await use(key));assert(await use("read"));assert.ok((await note()).includes(progress+"/3"));
      assert(await use("lift"));await wait("gw-law");
    }
    assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-law.js")).length),1);
    await p.goto(url+"&floor=3");await wait("gw-lawstacks");await shot("direct");
    assert(await use("read"));assert.match(await note(),/B-12/);
    assert.deepEqual(errors,[]);console.log("PASS law library articles, stacks, reading and floor changes");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
