// node tests/run.js tests/indoor-vettest.js [screenshot-directory]
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const path=require("node:path"),fs=require("node:fs"),dir=process.argv[3];
async function check(browser,mobile){
  const page=await browser.newPage(mobile?{viewport:{width:360,height:780},hasTouch:true,isMobile:true}:{viewport:{width:1024,height:616}});
  const errors=[],shots=dir&&dir!==".";
  page.setDefaultTimeout(120000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error"||/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text().slice(0,200));});
  const url=new URL(process.argv[2]);
  url.search="?interior=80&server=off&sw=0&"+(mobile?"lang=en&gfx=low":"lang=ko&gfx=high");
  const exit=new URL(url);exit.searchParams.delete("interior");
  await page.route(exit.href,r=>r.fulfill({contentType:"text/html",body:"<body id=returned></body>"}));
  const shot=async id=>{
    if(!shots)return;
    await page.evaluate(()=>new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(()=>f()))));
    fs.mkdirSync(dir,{recursive:true});
    await page.screenshot({path:path.join(dir,(mobile?"phone-":"pc-")+id+".png")});
  };
  await page.goto(url.href,{waitUntil:"commit"});
  await page.waitForFunction(()=>window.RoomPreview&&window.Rooms?.state().calls>0);
  const info=await page.evaluate(()=>({world:!!(window.__g||window.__rpg||window.RPGSave),s:Rooms.state(),baked:!!Rooms.live().light,
    files:performance.getEntriesByType("resource").map(r=>new URL(r.name).pathname)}));
  assert.equal(info.s.room,"gw-vmth");
  assert.ok(!info.world&&info.baked&&info.s.saved>100);
  assert.ok(!info.files.some(f=>/campus\.json|terrain\/|room-atrium|net\.js/.test(f)));
  assert.match(await page.locator("#rmTitle").innerText(),mobile?/Veterinary Hospital/:/동물병원/);
  const calls=[info.s.calls];
  async function controls(stick){
    await page.waitForFunction(visible=>{
      const numbered=/^1\s/.test(document.querySelector("#rmCams button")?.textContent||"");
      return !!document.querySelector("#rmStick").offsetWidth===visible&&numbered!==visible;
    },stick,{timeout:12000});
    assert.equal(await page.locator("#rmKeys").isVisible(),!stick);
  }
  await controls(mobile);
  assert.equal(/스틱|left stick/.test(await page.locator("#rmNote").textContent()),mobile);
  await shot("entry");
  if(!mobile){
    await page.setViewportSize({width:880,height:616});await controls(true);
    await page.setViewportSize({width:1024,height:616});await controls(false);
  }
  async function choose(id,key,walk){
    if(mobile){
      await page.locator("#rmAngles").tap();
      await page.locator('#rmCams [data-cam="'+id+'"]').tap();
    }else await page.keyboard.press(key);
    if(walk){
      await page.waitForFunction(id=>{
        const spot=Rooms.live().spots.find(s=>s.id===id),a=Rooms.state().avatar;
        return Math.hypot(a.x-spot.x,a.z-spot.z)<.01&&!document.getElementById("rmUse").hidden;
      },id);
      // Allow the arrival turn to settle before the comparison picture.
      if(shots)await page.waitForTimeout(1400);
    }else await page.waitForSelector('#rmCams [data-cam="'+id+'"][aria-pressed=true]',{state:"attached"});
    calls.push(await page.evaluate(()=>Rooms.state().calls));
    await shot(id);
  }
  const interact=()=>mobile?page.locator("#rmUse").tap():page.keyboard.press("e");
  await choose("hall","1",false);
  await choose("wait","2",false);
  await choose("bell","3",true);
  assert.equal(/^E\s/.test(await page.locator("#rmUse").textContent()),!mobile);
  await interact();assert.match(await page.locator("#rmNote").innerText(),mobile?/Ding/:/딩/);
  await choose("cat","4",true);
  await interact();assert.match(await page.locator("#rmNote").innerText(),mobile?/Walnut/:/호두/);
  await shot("visitor");
  await choose("exit","5",true);
  await interact();
  await page.waitForSelector("#returned",{state:"attached"});
  assert.equal(page.url(),exit.href);
  assert.ok(Math.max(...calls)<120,"room draw calls "+calls.join(","));
  assert.deepEqual(errors,[]);
  console.log(mobile?"mobile":"desktop","entry to waiting room, desk, cat and exit. Draws",calls.join("/"),"batches saved",info.s.saved);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{await check(browser,false);await check(browser,true);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
