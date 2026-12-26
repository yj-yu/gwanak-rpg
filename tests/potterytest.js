// node tests/run.js tests/potterytest.js [screenshots]   POTTERY_PC=1 for desktop
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const pc=!!process.env.POTTERY_PC,dir=process.argv[3],errors=[];
  const p=await b.newPage(pc?{viewport:{width:1220,height:780},deviceScaleFactor:.6}:
    {viewport:{width:390,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:.8});
  p.setDefaultTimeout(120000);
  p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
  p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
  const url=new URL(process.argv[2]);url.search="?interior=52&server=off"+(pc?"&gfx=high":"&gfx=low&lang=en");
  const back=new URL(url);back.searchParams.delete("interior");
  await p.route(back.href,r=>r.fulfill({contentType:"text/html",body:"<body id=outside>"}));
  await p.goto(url.href,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.Rooms?.state().room==="gw-pottery"&&Rooms.state().resident&&Rooms.state().calls>0);
  const [ck,s]=await p.evaluate(()=>[Rooms.check(),Rooms.state()]);
  console.log(ck,s);assert(!ck.spawnBlocked&&!ck.unreachable.length&&s.saved>100);
  async function shot(name){
    const calls=await p.evaluate(()=>Rooms.state().calls);
    console.log(name,calls);assert(calls>0&&calls<140);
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
  assert.match(await p.evaluate(()=>{Rooms.use("kiln");return document.getElementById("rmNote").textContent;}),pc?/먼저/:/first/);
  await go(1,"wheel",-1,.12);await action(pc?/달항아리/:/Moon jar/);
  await action(pc?/긴목병/:/Long-neck/);await p.waitForTimeout(850);await shot("wheel");
  await go(2,"glaze",-4,.28);await action(pc?/청자빛/:/Celadon/);await action(pc?/쪽빛/:/Indigo/);await shot("glaze");
  await go(3,"kiln",6.45,-1);await action(pc?/굽는 중/:/Firing/);
  await p.waitForTimeout(740);await shot("kiln");
  await p.waitForFunction(()=>/전시대에|Placed/.test(document.getElementById("rmNote").textContent));
  await go(4,"show",2,.62);await action(pc?/쪽빛.*긴목병/:/Indigo.*Long-neck/);await shot("display");
  assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-pottery.js")).length),1);
  await go(5,"exit",-1,2.95);await use();await p.waitForSelector("#outside",{state:"attached"});
  assert.deepEqual(errors,[]);console.log("PASS pottery walk, glazing, kiln, display and exit");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
