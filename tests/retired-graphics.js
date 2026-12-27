// node tests/run.js tests/retired-graphics.js
// Test a transient label alongside a texture retained for several restorations.
// The renderer is part of the game. No map data or network session is needed.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error"||/INVALID_/.test(m.text()))errors.push(m.text().slice(0,134));});
    await page.route("**/label-local.html*",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas>"}));
    await page.goto(new URL("label-local.html?server=off&diet=geo",process.argv[2]).href);
    for(const f of ["three.min.js","scene-rest.js"])await page.addScriptTag({path:path.resolve(f)});
    await page.evaluate(()=>{
      const renderer=new THREE.WebGLRenderer({canvas:document.getElementById("c"),antialias:false});
      const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);
      renderer.setSize(96,96);camera.position.z=3;
      window.__g={renderer,scene,camera,P:{x:0,z:0}};
    });
    await page.addScriptTag({path:path.resolve("mem-diet.js")});
    await page.waitForFunction(()=>window.MemDiet&&!MemDiet.off);
    const out=await page.evaluate(async()=>{
      const {renderer:r,scene,camera}=__g,cv=r.domElement,g=r.getContext(),ext=g.getExtension("WEBGL_lose_context");
      const label=()=>{
        const c=document.createElement("canvas");c.width=c.height=32;
        const ctx=c.getContext("2d");ctx.fillStyle="#227eee";ctx.fillRect(0,0,32,32);
        return new THREE.CanvasTexture(c);
      };
      const map=label(),later=label(),shared=label(),geo=new THREE.PlaneGeometry(1,1),mat=new THREE.MeshBasicMaterial({map});
      let signalled=0;
      shared.addEventListener("dispose",()=>signalled++);
      const alt=new THREE.WebGLRenderer();
      alt.initTexture(shared);
      const neighbour=alt.properties.get(shared).__webglTexture;
      scene.add(new THREE.Mesh(geo,mat));
      const paint=()=>{
        r.render(scene,camera);const pixel=new Uint8Array(4);
        g.readPixels(48,48,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
        return pixel[2];
      };
      const count=a=>a._listeners?.dispose?.length||0;
      r.initTexture(later);r.initTexture(shared);
      const start=paint(),base=[count(map),count(shared)];
      const passes=[];
      for(let i=0;i<3;i++){
        await new Promise((resolve,reject)=>{
          const tm=setTimeout(()=>reject(Error("restore timed out")),14000);
          cv.addEventListener("webglcontextlost",e=>{
            e.preventDefault();setTimeout(()=>ext.restoreContext(),110);
          },{once:true});
          cv.addEventListener("webglcontextrestored",()=>{clearTimeout(tm);resolve();},{once:true});
          ext.loseContext();
        });
        await new Promise(requestAnimationFrame);
        if(!i)later.dispose();
        const retired=g.getError();
        r.initTexture(shared);
        const blue=paint();
        passes.push({blue,retired,gl:g.getError(),handlers:[count(map),count(shared)],signalled,
          neighbour:alt.properties.get(shared).__webglTexture===neighbour&&alt.getContext().isTexture(neighbour)});
      }
      map.dispose();shared.dispose();
      const textures=g.getError();
      return {base,start,passes,signalled,textures,live:r.info.memory.textures};
    });
    console.log(JSON.stringify({out,errors:errors.slice(0,6)}));
    assert(out.start>150);
    for(const p of out.passes){
      assert(p.neighbour&&p.blue>150);
      assert.equal(p.signalled,0);
      assert.equal(p.retired,0);
      assert.equal(p.gl,0);
      assert.deepEqual(p.handlers,out.base);
    }
    assert.equal(out.signalled,1);
    assert.equal(out.textures,0);assert.equal(out.live,0);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
