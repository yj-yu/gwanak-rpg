// node tests/run.js tests/bloomtest.js [screenshots]   BLOOM_PC=1 for desktop.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const pc=!!process.env.BLOOM_PC,dir=process.argv[3],errors=[];
    const p=await b.newPage(pc?{viewport:{width:1190,height:760},deviceScaleFactor:.64}:
      {viewport:{width:390,height:835},deviceScaleFactor:.85,hasTouch:true,isMobile:true});
    p.setDefaultTimeout(140000);
    p.on("pageerror",e=>{console.log(e.message);errors.push(e.message);});
    p.on("console",e=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(e.text())||e.type()==="error"){console.log(e.text());errors.push(e.text());}});
    async function shot(k){
      if(!dir||dir===".")return;
      fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,k+".png")});
    }
    async function walk(i,id,x,z){
      if(pc)await p.keyboard.press(String(i));
      else {await p.locator("#rmAngles").tap();await p.locator('[data-cam="'+id+'"]').tap();}
      await p.waitForFunction(([x,z])=>{const a=Rooms.state().avatar;return a.x===x&&a.z===z;},[x,z]);
      await p.waitForTimeout(350);
    }
    const use=()=>pc?p.keyboard.press("e"):p.locator("#rmUse").tap();
    await p.goto(process.argv[2]+"?interior=200&server=off"+(pc?"&gfx=high":"&lang=en&gfx=low"),{waitUntil:"commit"});
    await p.waitForFunction(()=>window.Rooms?.state().room==="gw-bloom"&&Rooms.state().calls>0&&Rooms.state().resident);
    const [st,ck]=await p.evaluate(()=>[Rooms.state(),Rooms.check()]);
    console.log(st,ck);assert(!ck.spawnBlocked&&!ck.unreachable.length);assert(st.calls<145&&st.saved>300);
    await shot("arrival");
    assert(await p.evaluate(()=>Rooms.use("album")&&!document.querySelector("#rmInspect")));
    await walk(2,"sky",-4,4.41);await use();await shot("sky");
    await walk(3,"wind",4,4.41);await use();await shot("wind");
    await walk(1,"photo",0,5.02);
    await p.locator("#rmView").click();
    await p.waitForFunction(()=>Rooms.state().actor);
    await p.waitForTimeout(600);await shot("night");
    await use();await p.waitForFunction(()=>/걸었어요|hung/.test(document.getElementById("rmNote").textContent));
    await walk(5,"album",-4.7,5.92);await shot("wall");await use();
    await p.waitForSelector("#rmInspect");await shot("print");
    assert(await p.evaluate(pc=>{
      const picture=document.querySelector("#rmInspect"),{width:w,height:h}=picture;
      const pixels=picture.getContext("2d").getImageData(w/2-40,h/2-40,80,80).data;
      return (w>h)===pc&&pixels[3]===255&&new Set(pixels).size>20;
    },pc));
    await use();await p.waitForSelector("#rmInspect",{state:"detached"});
    await walk(4,"pond",-2.48,1.98);await use();await p.waitForTimeout(1500);await shot("koi");
    await walk(6,"exit",0,7.53);
    await p.route(/index\.html.*/,r=>r.fulfill({body:'<body id="outside">',contentType:"text/html"}));
    await use();await p.waitForSelector("#outside",{state:"attached"});
    assert.deepEqual(errors,[]);console.log("PASS garden lighting, breeze, self-portrait, print, pond and exit");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
