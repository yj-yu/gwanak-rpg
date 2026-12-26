// node tests/run.js tests/physicstest.js [screenshots]   PHYSICS_PC=1 for desktop
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const pc=!!process.env.PHYSICS_PC,dir=process.argv[3],errors=[];
  const p=await b.newPage(pc?{viewport:{width:1220,height:780},deviceScaleFactor:.52}:
    {viewport:{width:390,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:.85});
  p.setDefaultTimeout(120000);
  p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
  p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
  const url=new URL(process.argv[2]);url.search="?interior=13&server=off"+(pc?"&gfx=high":"&gfx=low&lang=en");
  const back=new URL(url);back.searchParams.delete("interior");
  await p.route(back.href,r=>r.fulfill({contentType:"text/html",body:"<body id=outside>"}));
  await p.goto(url.href,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.Rooms?.state().room==="gw-physics"&&Rooms.state().resident&&Rooms.state().calls>0);
  const [ck,s]=await p.evaluate(()=>[Rooms.check(),Rooms.state()]);
  console.log(ck,s);assert(!ck.spawnBlocked&&!ck.unreachable.length&&s.calls<60);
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
  await go(1,"wave",-2.5,-1.85);await action(/¼/);await shot("wave");
  await action(pc?/정지/:/Paused/);await action(/60/);
  await go(2,"look",-2.5-1.75,-3.35);await use();
  await p.waitForFunction(()=>/돌아가기|Back to bench/.test(document.getElementById("rmUse").textContent));
  await shot("side");await use();
  await go(3,"light",2.45-.72,-1.85);await action(/530 nm/);await shot("light");
  await go(4,"gap",2.45,-1.85);await action(/0.40 mm/);await action(/5.30 mm/);await shot("gap");
  await go(5,"read",2.45+.72,-1.85);await action(/1\/3/);await shot("read");
  await action(pc?/너무 멀어요/:/Too wide/);
  for(const [i,next] of [[2,"2/3"],[3,"3/3"]]){
   const msg=await p.evaluate(()=>{
    Rooms.use("light");Rooms.use("gap");Rooms.use("read");return document.getElementById("rmNote").textContent;
   });
   assert.ok(msg.includes(next),i);
  }
  await shot("done");
  await action(pc?/새 측정/:/new round/);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-physics.js")).length),1);
  await go(6,"exit",6-.66,3.95);await use();await p.waitForSelector("#outside",{state:"attached"});
  assert.deepEqual(errors,[]);console.log("PASS physics walk, pendulum view, fringes, restart and exit");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
