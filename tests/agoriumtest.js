// node tests/run.js tests/agoriumtest.js [screenshots]   AGORIUM_PC=1 for desktop
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 try{
  const pc=!!process.env.AGORIUM_PC,dir=process.argv[3],errors=[];
  const p=await b.newPage(pc?{viewport:{width:1220,height:780},deviceScaleFactor:.52}:
    {viewport:{width:390,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:.8});
  p.setDefaultTimeout(120000);
  p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
  p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text()))errors.push(m.text());});
  const url=new URL(process.argv[2]);url.search="?interior=920&server=off"+(pc?"&gfx=high":"&gfx=low&lang=en");
  const back=new URL(url);back.searchParams.delete("interior");
  await p.route(back.href,r=>r.fulfill({contentType:"text/html",body:"<body id=outside>"}));
  await p.addInitScript(()=>{
    const start=OscillatorNode.prototype.start;
    window.strikes=[];
    OscillatorNode.prototype.start=function(...args){
      window.strikes.push([this.frequency.value,args[0]]);
      return start.apply(this,args);
    };
  });
  async function checkTune(){
    const notes=await p.evaluate(()=>window.strikes);
    assert.equal(notes.length,7*3);
    const base=notes.filter((_,i)=>i%3===0);
    assert.deepEqual(base.map(([hz])=>Math.round(hz)),[440,392,294,440,392,330,262]);
    assert.deepEqual(base.map(([,t])=>Math.round(1000*(t-base[0][1]))),[0,920,1380,1840,2300,2760,3220]);
  }
  await p.goto(url.href,{waitUntil:"commit"});
  const wait=async id=>{
    await p.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().resident&&Rooms.state().calls>0,id);
    // 가구는 블렌더 부품 묶음으로 그린다: 놓인 부품 수와 묶어 그린 상자 수를 함께 본다
    const [ck,s,parts]=await p.evaluate(()=>[Rooms.check(),Rooms.state(),Rooms.live()?.look?.parts.length||0]);
    console.log(id,ck,s.calls,s.saved,parts);assert(!ck.spawnBlocked&&!ck.unreachable.length&&s.saved+parts>120);
  };
  await wait("gw-agorium");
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
  await use();
  const board=p.locator("#agorium-score"),pin=(i,key)=>board.locator('[data-beat="'+i+'"][data-pitch="'+key+'"]');
  const press=el=>pc?el.click():el.tap();
  await board.waitFor({state:"visible"});await shot("score");
  await press(pin(0,"A"));await press(pin(1,"E"));
  assert.equal(await pin(0,"A").getAttribute("aria-pressed"),"true");
  assert.equal(await pin(1,"E").getAttribute("aria-pressed"),"false");
  await p.evaluate(()=>window.strikes=[]);
  await press(board.getByText(pc?"미리 듣기":"Preview",{exact:true}));
  const tune=/A – G D A G E C/;
  assert.match(await board.locator('[role="status"]').textContent(),tune);
  await checkTune();await shot("pins");await use();assert.equal(await board.count(),0);
  await go(2,"play",1.76,-.36);await action(tune);
  await go(4,"lift",-4,5.55);await use();await wait("gw-dain");await shot("hall");
  await go(2,"lights",5,-4.59);await action(pc?/노을/:/Sunset/);
  await go(1,"show",0,-4.7);await p.evaluate(()=>window.strikes=[]);await action(tune);await checkTune();await p.waitForTimeout(260);await shot("bells");
  await go(3,"seat",0,5.32);await action(tune);await shot("seat");await use();
  await go(4,"lift",-4,9.55);await use();await wait("gw-agorium");
  await go(1,"edit",0,1.52);await use();await board.waitFor({state:"visible"});
  assert.match(await board.locator('[role="status"]').textContent(),tune);
  await p.locator("#rmView").click();assert.equal(await board.count(),0);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType("resource").filter(e=>e.name.includes("room-agorium.js")).length),1);
  await go(5,"exit",0,5.55);await use();await p.waitForSelector("#outside",{state:"attached"});
  assert.deepEqual(errors,[]);console.log("PASS 920 notes, rests, bells, lighting, lift round trip and exit");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
