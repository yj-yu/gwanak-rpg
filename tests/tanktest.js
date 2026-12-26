// node tests/run.js tests/tanktest.js [screenshots]   TANK_PC=1 for desktop
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const pc=!!process.env.TANK_PC,dir=process.argv[3],errors=[];
  const p=await b.newPage(pc?{viewport:{width:1220,height:780},deviceScaleFactor:.52}:
    {viewport:{width:390,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:.85});
  p.setDefaultTimeout(120000);
  p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
  p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
  const url=new URL(process.argv[2]);url.search="?interior=42&server=off"+(pc?"&gfx=high":"&gfx=low&lang=en");
  const back=new URL(url);back.searchParams.delete("interior");
  await p.route(back.href,r=>r.fulfill({contentType:"text/html",body:"<body id=outside>"}));
  await p.goto(url.href,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.Rooms?.state().room==="gw-tank"&&Rooms.state().resident&&Rooms.state().calls>0);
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
  await go(2,"speed",-4.75,58.75);await action(/5 m\/s.*20\.0 m/);
  await go(3,"wave",-3.55,58.75);await action(pc?/큰 물결/:/High waves/);await shot("panel");
  await go(1,"start",0,56.5);await action(/20\.0 m/);
  const waitUse=re=>p.waitForFunction(pattern=>new RegExp(pattern).test(document.getElementById("rmUse").textContent),re.source);
  const backToDeck=/걷기로 돌아가기|Back to deck/;
  await waitUse(/제동|Brake/);await shot("tow");
  // 단추 글이 매 프레임 바뀌는 동안에는 tap 이 자리가 멈추기를 기다리다 주행이 끝나 버린다. 바로 누른다
  await waitUse(/1[89]\.\d m|2\d\.\d m/);await p.evaluate(()=>document.getElementById("rmUse").click());await waitUse(backToDeck);
  const result=await p.locator("#rmNote").textContent();
  assert.match(result,/m  \/  .* m/);console.log(result);
  await shot("stop");await use();
  await go(4,"log",3.1,59.2);await use();await shot("booth");
  assert.equal(await p.locator("#rmNote").textContent(),result);
  await go(5,"replay",5.1,59.2);await use();await waitUse(/일시 정지|Pause/);
  await p.evaluate(()=>document.getElementById("rmUse").click());await waitUse(/재생|Play/);await shot("replay");await use();
  await waitUse(backToDeck);assert.equal(await p.locator("#rmNote").textContent(),result);
  await use();
  assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-tank.js")).length),1);
  await go(6,"exit",0,64.75);await use();await p.waitForSelector("#outside",{state:"attached"});
  assert.deepEqual(errors,[]);console.log("PASS tank deck controls, braking, booth, replay and exit");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
