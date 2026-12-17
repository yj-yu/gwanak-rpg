// node tests/run.js tests/designtest.js [screenshot directory]
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const mobile=!process.env.DESIGN_PC;
    const p=await b.newPage(mobile?{viewport:{width:390,height:820},deviceScaleFactor:.85,isMobile:true,hasTouch:true}:
      {viewport:{width:1240,height:760},deviceScaleFactor:.61});
    p.setDefaultTimeout(80000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
    const wait=id=>p.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().calls>0&&Rooms.state().resident,id);
    async function shot(name){
      const calls=await p.evaluate(()=>Rooms.state().calls);
      console.log(name,calls);assert.ok(calls>0&&calls<150);
      const dir=process.argv[3];
      if(dir&&dir!=="."){
        fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,name+".png")});
      }
    }
    const go=async(i,id,x,z)=>{
      if(mobile){await p.locator("#rmAngles").tap();await p.locator('[data-cam="'+id+'"]').tap();}
      else await p.keyboard.press(String(i));
      await p.waitForFunction(([x,z])=>{const a=Rooms.state().avatar;return a.x===x&&a.z===z;},[x,z]);
      await p.waitForTimeout(300);
    };
    const act=()=>mobile?p.locator("#rmUse").tap():p.keyboard.press("e");
    const note=()=>p.locator("#rmNote").textContent();
    await p.goto(process.argv[2]+"?interior=49&server=off"+(mobile?"&gfx=low&lang=en":"&gfx=high"));
    await wait("gw-design");await shot("arrival");
    await go(1,"wall",0,1.77);await shot("flat");await act();
    await go(2,"left",-5.42,-.81);await shot("left");
    await go(3,"right",5.42,-.81);await shot("right");
    await go(4,"lift",6,4.98);await act();await wait("gw-printroom");await shot("landing");
    await go(1,"motif",-.9,3.99);await act();assert.match(await note(),/관악산|Morning/);
    await go(2,"ink",.9,3.99);await act();assert.match(await note(),/주홍|Vermilion/);
    await act();assert.match(await note(),/노랑|Yellow/);await shot("proof");
    await go(3,"print",-3.76,-1.59);await act();assert.match(await note(),/#1/);
    await p.waitForTimeout(1400);await shot("press");await act();assert.match(await note(),/이미|Already/);
    await go(4,"frame",3.76,-2.18);await act();assert.match(await note(),/#1.*(노랑|Yellow)/);await shot("frame");
    await go(5,"lift",6,4.98);await act();await wait("gw-design");
    await go(1,"wall",0,1.77);await shot("published");await act();
    await go(2,"left",-5.42,-.81);await act();assert.match(await note(),/#1.*(노랑|Yellow)/);
    assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-design.js")).length),1);
    await go(5,"exit",0,4.98);
    await p.route(/index\.html.*/,r=>r.fulfill({contentType:"text/html",body:"<body id=returned>"}));
    await act();await p.waitForSelector("#returned",{state:"attached"});
    assert.equal(new URL(p.url()).searchParams.has("interior"),false);
    assert.deepEqual(errors,[]);console.log("PASS design, print, elevator, display and exit");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
