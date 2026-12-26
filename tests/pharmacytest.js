// node tests/run.js tests/pharmacytest.js [screenshots]   PHARMACY_PC=1 for desktop
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const pc=!!process.env.PHARMACY_PC,dir=process.argv[3],errors=[];
  const p=await b.newPage(pc?{viewport:{width:1220,height:780},deviceScaleFactor:.52}:
    {viewport:{width:390,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:.8});
  p.setDefaultTimeout(120000);
  p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
  p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
  const url=new URL(process.argv[2]);url.search="?interior=21&server=off"+(pc?"&gfx=high":"&gfx=low&lang=en");
  const back=new URL(url);back.searchParams.delete("interior");
  await p.route(back.href,r=>r.fulfill({contentType:"text/html",body:"<body id=outside>"}));
  await p.goto(url.href,{waitUntil:"commit"});
  const wait=async id=>{
    await p.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().resident&&Rooms.state().calls>0,id);
    const [ck,s]=await p.evaluate(()=>[Rooms.check(),Rooms.state()]);
    console.log(id,ck,s.calls,s.saved);assert(!ck.spawnBlocked&&!ck.unreachable.length&&s.calls<60);
  };
  await wait("gw-pharmacy");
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
  const lift=async(i,f,id)=>{
    await go(i,"to"+f,i===4?-4.2:4.2,6.45);await use();await wait("gw-"+id);
  };
  await go(1,"a",0,-4.35);await action(/2015/);await p.waitForTimeout(990);await shot("century");
  await go(2,"b",-4.25,-1.2);await action(/1\/3/);await action(/1\/3/);await shot("seal");
  await lift(4,3,"exchange");await shot("hall");
  await go(1,"a",0,-.75);await action(pc?/종탑/:/Bell/);await action(pc?/별/:/Star/);
  await p.waitForTimeout(1300);await shot("star");
  await go(2,"b",-4.25,-1.2);await action(/2\/3/);await shot("postcard");
  await lift(5,4,"balance");await shot("instrument");
  await go(1,"a",-.72,-1.15);await action(/1 g/);await shot("tilt");
  await go(2,"b",.72,-1.15);await action(/3 g/);await action(/3\/3/);
  await p.waitForTimeout(1100);await shot("level");
  await go(3,"card",4.95,1.7);await action(/3\/3/);await shot("pass");
  await lift(4,1,"pharmacy");
  await go(3,"card",4.95,1.7);await action(/3\/3/);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-pharmacy.js")).length),1);
  await go(6,"exit",0,6.45);await use();await p.waitForSelector("#outside",{state:"attached"});
  assert.deepEqual(errors,[]);console.log("PASS museum book, carousel, balance, stamps, 3 floors and exit");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
