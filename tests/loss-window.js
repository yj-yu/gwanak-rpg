// node tests/run.js tests/loss-window.js
// WEBGL_lose_context stops the device synchronously. A queued frame can run
// before the browser dispatches its loss event. Do not compile in that gap.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:340,height:480},isMobile:true});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error"||/INVALID_/.test(m.text()))errors.push(m.text().slice(0,110));});
    await page.route("**/loss-local.html*",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas>"}));
    await page.goto(new URL("loss-local.html?server=off&diet=geo",process.argv[2]).href);
    const text=f=>fs.readFileSync(f,"utf8");
    const guard=text("perf.js"),a=guard.indexOf("function emergencySave()"),b=guard.indexOf("if(!guardWebGLContext()",a);
    assert(a>=0&&b>a);
    await page.addScriptTag({content:guard.slice(a,b)+"\nguardWebGLContext();"});
    for(const f of ["three.min.js","scene-rest.js","mem-diet.js"])await page.addScriptTag({path:path.resolve(f)});
    await page.evaluate(()=>{
      const renderer=new THREE.WebGLRenderer({canvas:document.getElementById("c")});
      const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.1,30);
      camera.position.z=3;
      scene.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color:0x2244cc})));
      renderer.setSize(128,128);renderer.render(scene,camera);
      window.__g={renderer,scene,camera};
    });
    // Insert a sentinel at the head of the real batch queue.
    const src=text("static-batch.js"),k="function pump(){";
    assert(src.includes(k));
    await page.addScriptTag({content:src.replace(k,"API.probe=fn=>{jobs.unshift({next(){fn();return {done:true};}});pump();};"+k)});
    const result=await page.evaluate(async()=>{
      const {renderer:r,scene:s,camera:c}=__g;
      if(MemDiet.off||SceneRest.off||StaticBatch.off)throw Error("missing test hook");
      const gl=r.getContext(),ext=gl.getExtension("WEBGL_lose_context"),cv=r.domElement;
      if(!ext)throw Error("loss extension unavailable");
      let fired=0,queued=0,restored=0,paint=0;
      const issues=[];
      const tryOnce=(what,fn)=>{try{fn();}catch(e){issues.push([what,e.message]);}};
      const ready=new Promise((resolve,reject)=>{
        const t=setTimeout(()=>reject(Error("no recovery event")),12000);
        cv.addEventListener("webglcontextlost",()=>{fired++;setTimeout(()=>ext.restoreContext(),120);},{once:true});
        cv.addEventListener("webglcontextrestored",()=>{restored++;clearTimeout(t);resolve();},{once:true});
      });
      s.children[0].material=new THREE.MeshNormalMaterial();
      const before=s.onBeforeRender;
      s.onBeforeRender=function(...args){paint++;return before.apply(this,args);};
      ext.loseContext();
      const gap=gl.isContextLost()&&!fired&&!window.__gwCtxLost;
      tryOnce("render",()=>r.render(s,c));
      tryOnce("2D",()=>gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,128,128));
      tryOnce("array",()=>gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,128,128,2));
      StaticBatch.probe(()=>queued++);
      const interrupted={paint,queued};
      await ready;
      await new Promise(requestAnimationFrame);
      StaticBatch.probe(()=>queued++);
      r.render(s,c);
      const pixel=new Uint8Array(4);gl.readPixels(64,64,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      return {gap,fired,restored,interrupted,paint,queued,issues,blue:pixel[2],gl:gl.getError()};
    });
    console.log({...result,errors});
    assert(result.gap&&result.fired===1&&result.restored===1);
    assert.deepEqual(result.issues,[]);
    assert.deepEqual(result.interrupted,{paint:0,queued:0});
    assert(result.paint===1&&result.queued===1&&result.blue>160);
    assert.equal(result.gl,0);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
