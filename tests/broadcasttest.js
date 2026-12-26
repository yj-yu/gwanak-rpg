// node tests/run.js tests/broadcasttest.js [screenshots]   BROADCAST_PC=1 for desktop
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const pc=!!process.env.BROADCAST_PC,dir=process.argv[3],errors=[];
  const p=await b.newPage(pc?{viewport:{width:1220,height:780},deviceScaleFactor:.52}:
    {viewport:{width:390,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:.85});
  p.setDefaultTimeout(120000);
  p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
  p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
  const url=new URL(process.argv[2]);url.search="?interior=64&server=off"+(pc?"&gfx=high":"&gfx=low&lang=en");
  const back=new URL(url);back.searchParams.delete("interior");
  await p.route(back.href,r=>r.fulfill({contentType:"text/html",body:"<body id=outside>"}));
  await p.goto(url.href,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.Rooms?.state().room==="gw-broadcast"&&Rooms.state().resident&&Rooms.state().calls>0);
  const [ck,s]=await p.evaluate(()=>[Rooms.check(),Rooms.state()]);
  console.log(ck,s);assert(!ck.spawnBlocked&&!ck.unreachable.length);
  // Panels, lights and desks are kit parts. Each family is one draw.
  const parts=await p.evaluate(()=>Rooms.live().look?.parts.length||0);assert(parts>250,"kit parts "+parts);
  async function shot(name){
    const calls=await p.evaluate(()=>Rooms.state().calls);
    console.log(name,calls);assert(calls>0&&calls<60);
    if(dir&&dir!=="."){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,name+".png")});}
  }
  async function go(i,id,x,z){
    if(pc)await p.keyboard.press(String(i));
    else{await p.locator("#rmAngles").tap();await p.locator('[data-cam="'+id+'"]').tap();}
    await p.waitForFunction(([x,z])=>{const a=Rooms.state().avatar;return a.x===x&&a.z===z;},[x,z]);
    await p.waitForTimeout(320);
  }
  const use=()=>pc?p.keyboard.press("e"):p.locator("#rmUse").tap();
  async function action(pattern){
    await use();const msg=await p.locator("#rmNote").textContent();console.log(msg);assert.match(msg,pattern);
  }
  await shot("arrival");
  await go(1,"a",-2.65,.48);await action(/A /);await shot("presenter");await use();
  await go(3,"weather",4.56,-3.5);await action(/B /);await shot("weather");
  await go(2,"b",2.65,.48);await action(/B /);await shot("model");await use();
  await go(4,"direct",-.58,7.47);await shot("console");await action(/1\/4.*B /);
  await use();
  await p.waitForFunction(()=>/2\/4.*A /.test(document.getElementById("rmNote").textContent));
  await use();
  await p.waitForFunction(()=>/4\/4.*B /.test(document.getElementById("rmNote").textContent));
  await use();
  await p.waitForFunction(()=>/걷기로 돌아가기|Back to floor/.test(document.getElementById("rmUse").textContent));
  const result=await p.locator("#rmNote").textContent();console.log(result);
  assert.match(result,pc?/성공.*최고 기록/:/Correct.*Best/);
  await use();
  await go(5,"report",.58,7.47);await use();await shot("results");
  assert.equal(await p.locator("#rmNote").textContent(),result);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-broadcast.js")).length),1);
  await go(6,"exit",0,8.53);await use();await p.waitForSelector("#outside",{state:"attached"});
  assert.deepEqual(errors,[]);console.log("PASS studio, miniature, control room, rehearsal, scores and exit");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
