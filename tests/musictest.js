// node tests/run.js tests/musictest.js [screenshots]
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const mobile=!!process.env.MUSIC_PHONE;
    const p=await browser.newPage(mobile?{viewport:{width:390,height:820},deviceScaleFactor:.76,isMobile:true,hasTouch:true}:
      {viewport:{width:1240,height:760},deviceScaleFactor:.55});
    const errors=[];
    p.on("pageerror",e=>{errors.push(e.message);console.error(e);});
    p.on("console",e=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(e.text())){errors.push(e.text());console.error(e.text());}});
    p.setDefaultTimeout(110000);
    await p.addInitScript(()=>{
      window.contexts=[];window.strikes=0;
      window.AudioContext=class extends AudioContext{
        constructor(){super();contexts.push(this);}
        createOscillator(){strikes++;return super.createOscillator();}
      };
    });
    await p.goto(process.argv[2]+"?interior=54&server=off"+(mobile?"&gfx=low&lang=en":"&gfx=high"));
    await p.waitForFunction(()=>window.Rooms?.state().room==="gw-music"&&Rooms.state().calls>0&&Rooms.state().resident);
    const ck=await p.evaluate(()=>Rooms.check());
    assert(!ck.spawnBlocked&&!ck.unreachable.length);
    const shot=async name=>{
      const s=await p.evaluate(()=>Rooms.state());
      console.log(name,s.calls,s.saved);assert(s.calls>0&&s.calls<145);
      if(process.argv[3]&&process.argv[3]!=="."){
        fs.mkdirSync(process.argv[3],{recursive:true});
        await p.screenshot({path:path.join(process.argv[3],name+".png")});
      }
    };
    const click=s=>mobile?p.locator(s).tap():p.locator(s).click();
    async function walk(id,x,z){
      if(mobile)await click("#rmAngles");
      await click('[data-cam="'+id+'"]');
      await p.waitForFunction(([x,z])=>{const a=Rooms.state().avatar;return a.x===x&&a.z===z;},[x,z]);
      await p.waitForTimeout(300);
    }
    await shot("entry");
    await walk("piano",0,1.68);await shot("piano");await click("#rmUse");
    await p.waitForSelector("#music-keys button[data-note]");
    assert.equal(await p.evaluate(()=>contexts.length),0);
    await shot("keys");
    for(const n of [0,1,8,12])await click('[data-note="'+n+'"]');
    assert.equal(await p.locator("#music-keys span").textContent(),"C C♯ G♯ C⁵");
    assert.equal(await p.evaluate(()=>contexts.length),1);
    const before=await p.evaluate(()=>strikes);
    await click("#rmUse");
    assert.equal(await p.evaluate(()=>strikes),before*2);
    await click("#rmView");
    assert.equal(await p.locator("#music-keys").count(),0);
    await p.waitForFunction(()=>contexts[0].state==="closed");
    await walk("tempo",2.1,-.3);await click("#rmUse");await shot("tempo");
    assert.match(await p.locator("#rmNote").textContent(),/120 BPM/);
    await walk("view",1.88,-2.35);await click("#rmUse");await shot("stars");
    await p.evaluate(()=>localStorage.setItem("gwanak.audio.v1",'{"mute":true}'));
    await walk("piano",0,1.68);await click("#rmUse");await click('[data-note="5"]');
    assert.match(await p.locator("#music-keys span").textContent(),/C C♯ G♯ C⁵ F/);
    assert.equal(await p.evaluate(()=>contexts.length),1);
    await walk("exit",0,2.89);
    assert.equal(await p.locator("#music-keys").count(),0);
    assert.deepEqual(errors,[]);console.log("PASS music studio");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
