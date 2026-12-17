// node tests/run.js tests/culturetest.js [screenshot-directory]
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const mobile=!!process.env.CULTURE_MOBILE;
    const p=await b.newPage(mobile?{viewport:{width:390,height:844},deviceScaleFactor:.75,isMobile:true,hasTouch:true}:
      {viewport:{width:1200,height:780},deviceScaleFactor:.5});
    const errors=[];
    p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
    p.on("console",m=>{if(/\[rooms\]|Rooms spot|THREE.WebGLProgram/.test(m.text())){console.error(m.text());errors.push(m.text());}});
    p.setDefaultTimeout(80000);
    await p.addInitScript(()=>{
      const contexts=window.contexts=[];
      if(window.AudioContext){
        const Native=window.AudioContext;
        window.AudioContext=class extends Native{constructor(){super();contexts.push(this);}};
      }
      if(location.search.includes("gfx=low"))localStorage.setItem("gwanak.audio.v1",JSON.stringify({mute:true}));
    });
    await p.goto(process.argv[2]+"?interior=73&server=off"+(mobile?"&lang=en&gfx=low":"&gfx=high"));
    await p.waitForFunction(()=>window.Rooms?.state().room==="gw-culture"&&Rooms.state().calls&&Rooms.state().resident);
    const check=await p.evaluate(()=>Rooms.check());
    assert(!check.spawnBlocked&&!check.unreachable.length);
    async function shot(name){
      const calls=await p.evaluate(()=>Rooms.state().calls);console.log(name,calls);
      assert(calls>0&&calls<145);
      const dir=process.argv[3];
      if(dir&&dir!=="."){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,name+".png")});}
    }
    async function use(id,re){
      const text=await p.evaluate(id=>{
        if(!Rooms.use(id))throw Error("Missing action "+id);
        return document.getElementById("rmNote").textContent;
      },id);
      assert.match(text,re);
    }
    await shot("hall");
    await use("play",/자하연|Moon/);
    await use("song",/왈츠|Waltz/);
    await use("light",/저녁놀|Sunset/);await use("light",/오로라|Aurora/);
    await p.evaluate(()=>Rooms.setCam("view"));
    await p.waitForTimeout(280);
    await shot("balcony");
    await use("play",/멈췄|stopped/);await use("play",/왈츠|Waltz/);
    assert.equal(await p.evaluate(()=>contexts.length),mobile?0:3);
    await p.evaluate(()=>{RoomPreview.leave=()=>{};Rooms.use("exit");});
    await p.waitForFunction(()=>!Rooms.isOpen()&&contexts.every(c=>c.state==="closed"));
    assert.deepEqual(errors,[]);console.log("PASS New House stage, programme, lighting, audio lifecycle and exit");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
