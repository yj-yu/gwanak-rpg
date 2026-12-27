// node tests/run.js tests/tree-recovery.js
// Actual low-quality tree meshes, worker, distant atlas and WebGL2 renderer.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const errors=[];
  try{
    const p=await browser.newPage({viewport:{width:360,height:220}});
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error"||/INVALID_|Trees bake/.test(m.text()))errors.push(m.text().slice(0,160));});
    await p.goto(new URL("tests/treeview.html?treeview=1&gfx=low&server=off",process.argv[2]).href);
    await p.waitForFunction(()=>window.ready,null,{timeout:140000});
    const samples=await p.evaluate(async()=>{
      if(!Trees.ready||Trees.error)throw Error(Trees.error||"no trees");
      const gl=R.getContext(),cv=R.domElement;
      const setup={season:"summer",far:true,row:["oak","zelkova","cherry"],gap:8};
      const snap=async o=>{
        const r=await view(o);
        const pixels=new Uint8Array(cv.width*cv.height*4);
        gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return {pixels,error:r.gl||gl.getError()};
      };
      const empty=await snap({...setup,row:[]});
      const measure=async tag=>{
        const s=await snap(setup);let changed=0;
        for(let i=0;i<s.pixels.length;i+=4)if(Math.abs(s.pixels[i+1]-empty.pixels[i+1])>12)changed++;
        return {tag,trees:Trees.count(),changed,gl:s.error,geometry:R.info.memory.geometries};
      };
      const out=[await measure("before")];
      for(const stage of ["finished","interrupted"]){
        if(stage==="interrupted"){
          await Trees.setSeason("summer");
          await new Promise(requestAnimationFrame);
          if(!Trees.busy())throw Error("expected unfinished atlas");
        }
        const ext=gl.getExtension("WEBGL_lose_context");
        await new Promise((resolve,reject)=>{
          const t=setTimeout(()=>reject(Error("no restore")),12000);
          cv.addEventListener("webglcontextlost",e=>{e.preventDefault();setTimeout(()=>ext.restoreContext(),180);},{once:true});
          cv.addEventListener("webglcontextrestored",()=>{clearTimeout(t);resolve();},{once:true});
          ext.loseContext();
        });
        await settle();
        if(Trees.busy())throw Error("atlas did not finish");
        out.push(await measure(stage));
      }
      for(let i=0;i<2;i++){await Trees.setSeason("summer");await settle();}
      out.push(await measure("repeat"));
      return out;
    });
    console.log({samples,errors});
    for(const s of samples){
      assert.equal(s.trees,3);
      assert.equal(s.gl,0);
      assert(s.changed>1000&&Math.abs(s.changed-samples[0].changed)<samples[0].changed*.1);
    }
    assert.equal(samples[3].geometry,samples[2].geometry);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
