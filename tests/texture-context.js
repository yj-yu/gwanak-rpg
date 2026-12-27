// node tests/run.js tests/texture-context.js
// Keep a real upload pending during loss. A restored packer must be able to
// compress and read new textures without using any handle from its last run.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:384,height:240}});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/INVALID_|wrong context|[Ww]ebGLProgram/.test(m.text()))errors.push(m.text().slice(0,153));});
    await page.route("**/pack-local.html*",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas>"}));
    await page.goto(new URL("pack-local.html?diet=tex",process.argv[2]).href);
    await page.addScriptTag({path:path.resolve("three.min.js")});
    await page.evaluate(()=>{
      const r=new THREE.WebGLRenderer({canvas:document.getElementById("c")});
      r.setSize(384,240);
      window.__g={renderer:r,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera()};
    });
    await page.addScriptTag({path:path.resolve("mem-diet.js")});
    await page.waitForFunction(()=>window.TexPack&&(!TexPack.kind||TexPack.stats.test!==undefined),null,{timeout:30000});
    const info=await page.evaluate(async()=>{
      const p=TexPack,r=__g.renderer,gl=r.getContext(),c=gl.canvas;
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const initial=p.stats.test,kind=p.kind;
      if(!kind)return {unsupported:true};
      const t=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      let completed=-1;
      p.pack({tex:t,w:256,h:256}).then(n=>completed=n);
      p.step(12);r.resetState();
      const pending=!!p.jobs[0]?.pbo;
      const ext=gl.getExtension("WEBGL_lose_context");
      await new Promise((done,fail)=>{
        const timer=setTimeout(()=>fail(Error("no restore event")),15000);
        c.addEventListener("webglcontextlost",e=>{e.preventDefault();setTimeout(()=>ext.restoreContext(),80);},{once:true});
        c.addEventListener("webglcontextrestored",()=>{clearTimeout(timer);done();},{once:true});
        ext.loseContext();
      });
      for(let i=0;i<480&&p.stats.test===undefined;i++)await frame();
      await frame();
      const restored=p.stats.test,jobs=p.jobs.length,err=gl.getError(),canceled=completed;
      const trial=await p.selftest(async()=>{p.step(4096);r.resetState();await frame();});
      const finish=gl.getError();
      return {kind,initial,restored,pending,canceled,jobs,err,trial,finish};
    });
    console.log(JSON.stringify({info,errors:errors.slice(0,6)}));
    if(info.unsupported){console.log("SKIP no BC7 or ASTC support");return;}
    assert(info.pending&&info.initial<9,"an active upload on a working compressor");
    assert.equal(info.canceled,0,"the old upload settled as canceled");
    assert.equal(info.jobs,0);assert.equal(info.err,0);
    assert(info.restored<9&&info.trial.ok,"a fresh texture survives compression and readback");
    assert.equal(info.finish,0);assert.deepEqual(errors,[]);
    console.log("PASS texture context recovery");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
