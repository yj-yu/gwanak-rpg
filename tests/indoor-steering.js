// node tests/run.js tests/indoor-steering.js [screenshots]  STEERING_PC=1 for keyboard
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const pc=!!process.env.STEERING_PC,dir=process.argv[3],errors=[];
  const p=await b.newPage(pc?{viewport:{width:1220,height:780},deviceScaleFactor:.52}:
    {viewport:{width:390,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:.8});
  p.setDefaultTimeout(90000);
  p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
  p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
  const url=new URL(process.argv[2]);url.search="?interior=64&server=off"+(pc?"&gfx=high":"&gfx=low&lang=en");
  const back=new URL(url);back.searchParams.delete("interior");
  await p.route(back.href,r=>r.fulfill({contentType:"text/html",body:"<body id=outside>"}));
  await p.goto(url.href,{waitUntil:"commit"});
  await p.waitForFunction(()=>window.Rooms?.state().room==="gw-broadcast"&&Rooms.state().resident&&Rooms.state().calls>0);
  async function shot(name){
    if(dir&&dir!=="."){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,name+".png")});}
  }
  async function guide(i,id){
    if(pc)await p.keyboard.press(String(i));
    else{await p.locator("#rmAngles").tap();await p.locator('[data-cam="'+id+'"]').tap();}
  }
  const arrive=(x,z)=>p.waitForFunction(([x,z])=>{
    const a=Rooms.state().avatar;return a.x===x&&a.z===z&&document.getElementById("rmStop").hidden;
  },[x,z]);
  const use=()=>pc?p.keyboard.press("e"):p.locator("#rmUse").tap();
  const stop=p.locator("#rmStop");
  await guide(4,"direct");await stop.waitFor({state:"visible"});
  assert.match(await stop.textContent(),pc?/멈추기.*방송 연습/:/Stop.*Rehearsal/);
  assert(await p.locator("#rmUse").isHidden());
  await shot("walk");
  if(pc)await p.keyboard.press("e");else await stop.tap();
  const pos=()=>p.evaluate(()=>Rooms.state().avatar);
  const halted=await pos();
  await p.waitForTimeout(450);assert.deepEqual(await pos(),halted);assert(await stop.isHidden());
  assert.notEqual(halted.z,7.47);
  // Watch the actual render camera. Looking aside must not interrupt
  // navigation or snap back when the destination is reached.
  await p.evaluate(()=>{
    const look=THREE.PerspectiveCamera.prototype.lookAt;
    THREE.PerspectiveCamera.prototype.lookAt=function(...args){
      const v=look.apply(this,args);
      const f=this.getWorldDirection(new THREE.Vector3());
      window.heading=Math.atan2(-f.x,-f.z);return v;
    };
  });
  await guide(4,"direct");await stop.waitFor({state:"visible"});
  await p.mouse.move(110,320);await p.mouse.down();await p.mouse.move(270,320);await p.mouse.up();
  await p.waitForTimeout(300);const yaw=await p.evaluate(()=>window.heading);
  await arrive(-.58,7.47);await p.waitForTimeout(500);
  assert(Math.abs(yaw-await p.evaluate(()=>window.heading))<.001);
  await guide(5,"report");await arrive(.58,7.47);await use();
  assert.match(await p.locator("#rmNote").textContent(),pc?/먼저/:/first/);
  await p.locator("#rmView").click();await p.waitForFunction(()=>Rooms.state().actor);
  await guide(3,"weather");await stop.waitFor({state:"visible"});await shot("third");
  await arrive(4.56,-3.5);await use();
  assert.match(await p.locator("#rmNote").textContent(),/B /);await shot("weather");
  await guide(6,"exit");await arrive(0,8.53);await use();await p.waitForSelector("#outside",{state:"attached"});
  assert.deepEqual(errors,[]);console.log("PASS",pc?"keyboard":"touch","stop, drag override, third person, interaction and exit",halted);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
