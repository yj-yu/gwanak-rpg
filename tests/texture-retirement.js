// node tests/run.js tests/texture-retirement.js
// A released label must not be uploaded again by background prefetch.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:360,height:720},isMobile:true});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/INVALID_|wrong context|[Ww]ebGLProgram/.test(m.text()))errors.push(m.text().slice(0,153));});
    await page.route("**/pack-local.html*",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas><div id=loading></div>"}));
    await page.goto(new URL("pack-local.html?diet=tex,geo",process.argv[2]).href);
    await page.addScriptTag({path:path.resolve("three.min.js")});
    await page.evaluate(()=>{
      const r=new THREE.WebGLRenderer({canvas:document.getElementById("c")});
      r.setSize(384,240);
      Object.defineProperty(navigator,"deviceMemory",{value:2});
      window.__lean=window.__isMobile=true;
      window.__g={renderer:r,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera()};
    });
    await page.addScriptTag({path:path.resolve("mem-diet.js")});
    await page.waitForFunction(()=>window.TexPack&&(!TexPack.kind||TexPack.stats.test!==undefined),null,{timeout:30000});
    await page.waitForFunction(()=>MemDiet.stats().vault.ready);
    const info=await page.evaluate(async()=>{
      const p=TexPack,r=__g.renderer,gl=r.getContext(),c=gl.canvas;
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const initial=p.stats.test,kind=p.kind;
      if(!kind)return {unsupported:true};
      if(!(initial<9))throw Error("compression self-test failed");
      const labels=Array.from({length:8},(_,i)=>{
        const img=document.createElement("canvas");img.width=img.height=256;
        const ctx=img.getContext("2d");ctx.fillStyle=i%2?"#126ed0":"#c9391f";ctx.fillRect(0,0,256,256);
        const t=new THREE.CanvasTexture(img);
        if(i%2)r.initTexture(t);
        t.dispose();
        return t;
      });
      const handle=t=>r.properties.get(t).__webglTexture;
      const pre=MemDiet.left(),live=new THREE.CanvasTexture(labels[0].image);
      const initialCount=r.info.memory.textures;
      const until=async fn=>{for(let i=0;!fn();i++){if(i>1000)throw Error("compression did not settle");await frame();}};
      await until(()=>p.packed.has(handle(live))&&!p.jobs.length&&!MemDiet.left());
      const resurrected=labels.filter(handle).length,after=r.info.memory.textures,early=MemDiet.stats().early;
      // The owner may upload the same object again, with or without an update.
      const t=labels[1],u=labels[2];
      t.needsUpdate=true;
      r.initTexture(u);
      await until(()=>p.packed.has(handle(t))&&p.packed.has(handle(u))&&!p.jobs.length);
      const pixel=Array.from(p.read(handle(t),256,256,false).subarray(0,4));
      r.resetState();
      const reused=r.info.memory.textures;
      live.dispose();for(const item of labels)item.dispose();
      return {kind,initialCount,pre,resurrected,after,early,pixel,reused,final:r.info.memory.textures,error:gl.getError()};
    });
    console.log(JSON.stringify({info,errors:errors.slice(0,6)}));
    if(info.unsupported){console.log("SKIP no BC7 or ASTC support");return;}
    assert.deepEqual(errors,[]);assert.equal(info.error,0);
    assert.equal(info.initialCount,0);assert.equal(info.final,0);
    assert.equal(info.resurrected,0,"disposed textures were uploaded again");
    assert.equal(info.pre,0);assert.equal(info.early,1);
    assert.equal(info.after,1);assert.equal(info.reused,3);
    assert(Math.abs(info.pixel[2]-208)<6);
    console.log("PASS discarded textures, live prefetch and intentional reuse");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
