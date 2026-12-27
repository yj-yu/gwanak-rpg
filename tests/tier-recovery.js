// node tests/run.js tests/tier-recovery.js
// perf.js installs its guard before the renderer. A tier change can dispose
// materials immediately, so Three must have forgotten all old GPU handles.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:320,height:200}});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/INVALID_|wrong context|[Ww]ebGLProgram/.test(m.text()))errors.push(m.text().slice(0,145));});
    await page.route("**/tier-local.html",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas>"}));
    await page.goto(new URL("tier-local.html",process.argv[2]).href);
    await page.addScriptTag({path:path.resolve("three.min.js")});
    const source=fs.readFileSync("perf.js","utf8"),a=source.indexOf("function emergencySave()"),b=source.indexOf("if(!guardWebGLContext()",a);
    assert(a>=0&&b>a);
    await page.addScriptTag({content:source.slice(a,b)+"\nguardWebGLContext();"});
    const info=await page.evaluate(async()=>{
      const canvas=document.getElementById("c"),r=new THREE.WebGLRenderer({canvas});
      const gl=r.getContext(),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,1,.1,30);
      const cube=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial());
      scene.add(cube,new THREE.AmbientLight(0xffffff,2));camera.position.z=3;
      r.setSize(128,128);r.render(scene,camera);
      const steps=[],frames=[],saves=[];
      let previous=r.info,released=0;
      window.RPGSave={save:(...args)=>saves.push(args)};
      window.GFX={releaseTargets(){released++;},stepDown(why){
        steps.push([why,r.info!==previous,window.__gwCtxLost]);
        dispatchEvent(new CustomEvent("gwanak:gfx"));
      }};
      addEventListener("gwanak:gfx",()=>{
        const old=cube.material;cube.material=old.clone();old.dispose();
      });
      for(let n=0;n<2;n++){
        previous=r.info;
        const ext=gl.getExtension("WEBGL_lose_context");
        if(!ext)throw Error("WebGL loss extension required");
        await new Promise((done,fail)=>{
          const t=setTimeout(()=>fail(Error("missing restored event")),12000);
          canvas.addEventListener("webglcontextlost",()=>{
            if(!window.__gwCtxLost)fail(Error("renderer still active"));
            // The guard appends its recovery listener on loss. Register last
            // so the next loss cannot start before that listener has run.
            canvas.addEventListener("webglcontextrestored",()=>{clearTimeout(t);done();},{once:true});
            setTimeout(()=>ext.restoreContext(),110);
          },{once:true});
          ext.loseContext();
        });
        r.render(scene,camera);
        const p=new Uint8Array(4);gl.readPixels(64,64,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
        frames.push([gl.getError(),r.info.render.calls,p[0]>50]);
      }
      return {steps,frames,saves,released};
    });
    console.log(JSON.stringify({info,errors:errors.slice(0,4)}));
    assert.equal(info.released,2);
    assert.deepEqual(info.saves,[["auto",true],["auto",true]]);
    assert.deepEqual(info.steps,[["ctx-restore",true,false],["ctx-restore",true,false]]);
    assert.deepEqual(info.frames,[[0,1,true],[0,1,true]]);
    assert.deepEqual(errors,[]);
    console.log("PASS tier recovery");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
