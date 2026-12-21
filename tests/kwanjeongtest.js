// node tests/run.js tests/kwanjeongtest.js [screenshots]
// Exercise the real renderer on an isolated floor, without advancing a player's clock.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1240,height:790},hasTouch:true});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error"||/THREE.WebGLProgram|\[rooms\]|Rooms spot/.test(m.text()))errors.push(m.text().slice(0,512));});
    const url=new URL("test-room.html?server=off",base);
    await page.route(url.href,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta charset=utf-8><style>body{font-family:sans-serif}</style><body></body>'}));
    await page.goto(url.href);
    for(const src of ["three.min.js","play-kit.js","indoor-access.js","rooms.js"])await page.addScriptTag({url:new URL(src,base).href});
    await page.evaluate(()=>{
      window.__g={P:{},toast:console.warn};
      PlayKit.hour=()=>12;PlayKit.rain=()=>false;
      window.floorData={dong:"62-1",k:"library"};
      // Advance only the lighting transitions during a screenshot run.
      window.defReady=IndoorAccess.prepare(floorData).then(def=>{
        const build=def.build;
        def.build=c=>{
          const add=c.anim;
          c.anim=f=>add(t=>f(t,3));
          build(c);
          const mesh=c.scene.getObjectByName("kwanjeong-8a-seats");
          const v=mesh.instanceMatrix.array,points=new Set();
          for(let i=0;i<mesh.count*16;i+=16){
            if(!Number.isFinite(v[i+12]+v[i+14])||Math.abs(v[i+13])>.002)throw Error("seat off floor");
            points.add(v[i+12].toFixed(3)+","+v[i+14].toFixed(3));
          }
          window.seats={low:!!c.low,count:mesh.count,unique:points.size};
        };
      });
      return window.defReady;
    });
    const draw=async name=>{
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
      if(dir&&dir!=="."){
        fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,name+".png")});
      }
    };
    const enter=async()=>{
      assert.ok(await page.evaluate(()=>IndoorAccess.visit(floorData,false)));
      const seats=await page.evaluate(()=>window.seats);
      assert.equal(seats.count,728);assert.equal(seats.unique,728);
      assert.equal(seats.low,page.viewportSize().width<=390);
      const ck=await page.evaluate(()=>Rooms.check());
      assert.equal(ck.spawnBlocked,false);assert.deepEqual(ck.unreachable,[]);
    };
    await enter();
    await draw("day");
    const st=await page.evaluate(()=>Rooms.state());
    console.log(st);
    assert.equal(st.room,"gw-kwanjeong");assert.ok(st.saved>600&&st.calls<140);
    await page.keyboard.press("4");await draw("sunset");
    await page.keyboard.press("1");await draw("window");
    assert.match(await page.locator("#rmUse").textContent(),/풍경/);
    await page.keyboard.press("e");await draw("night");
    await page.keyboard.press("4");await draw("rain");
    await page.keyboard.press("4");await page.keyboard.press("2");await draw("desk");
    const use=page.locator("#rmUse"),message=page.locator("#rmNote");
    assert.match(await use.textContent(),/열람등/);
    await page.keyboard.press("e");assert.match(await message.textContent(),/열람등을 껐/);
    await page.keyboard.press("3");await draw("before-note");
    const byKeys=await use.textContent();
    await page.keyboard.press("e");await draw("satchel");
    assert.match(await message.textContent(),/쉬어 가도/,"E should read the bag in view");
    assert.match(byKeys,/읽기/);assert.match(await use.innerText(),/남기기/);
    await page.keyboard.press("e");await draw("reply");
    assert.match(await message.textContent(),/답장을 가방/);
    assert.ok(await page.evaluate(()=>Rooms.use("weather")&&Rooms.use("lamp")&&!Rooms.defs["gw-studygarden"]));
    await page.keyboard.press("5");
    await page.waitForFunction(()=>Rooms.state().room==="gw-studygarden");
    await draw("garden");
    assert.deepEqual(await page.evaluate(()=>Rooms.check().unreachable),[]);
    if(await page.locator("#rmAngles").isVisible())await page.locator("#rmAngles").tap();
    await page.locator('[data-cam="lift"]').tap();
    await page.waitForFunction(()=>Rooms.state().room==="gw-kwanjeong");
    assert.ok(await page.evaluate(()=>Rooms.use("reply")&&document.getElementById("rmNote").textContent.includes("다음 사람")));
    assert.ok(await page.evaluate(()=>Rooms.use("exit")&&!window.__indoor));
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{window.GFX={tier:"low"};});
    await enter();
    await page.locator("#rmAngles").tap();
    await page.locator('[data-cam="sky"]').tap();
    await draw("portrait");
    assert.equal(await page.evaluate(()=>PlayKit.hour()),12);
    assert.ok(await page.evaluate(()=>Rooms.use("reply")&&document.getElementById("rmNote").textContent.includes("먼저")));
    await page.locator("#rmAngles").tap();
    await page.locator('[data-cam="bag"]').tap();
    await draw("touch-bag");
    assert.ok(await use.isVisible());assert.match(await use.textContent(),/읽기/);
    await use.tap();await draw("touch-note");
    assert.match(await message.textContent(),/쉬어 가도/);
    await use.tap();await draw("touch-reply");
    assert.match(await message.textContent(),/답장을 가방/);
    await page.locator("#rmExit").tap();
    assert.ok(await page.evaluate(()=>!Rooms.isOpen()&&!window.__indoor));
    await page.setViewportSize({width:320,height:568});
    await enter();
    await page.locator("#rmAngles").tap();
    await page.locator('[data-cam="seat"]').tap();
    await use.tap();await draw("small-lamp");
    assert.match(await message.textContent(),/열람등을 껐/);
    await page.locator("#rmExit").tap();
    assert.ok(await page.evaluate(()=>!Rooms.isOpen()));
    assert.deepEqual(errors,[]);
    console.log("PASS: Kwanjeong rendering, sky, paths, camera controls, notes and fresh entry");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
