// node tests/run.js tests/geometry-context.js
// A visible object can be removed several frames after a GPU reset.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:320,height:200}});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/INVALID_|wrong context|[Ww]ebGLProgram/.test(m.text()))errors.push(m.text().slice(0,177));});
    await page.route("**/geometry-local.html*",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas>"}));
    await page.goto(new URL("geometry-local.html?diet=geo&server=off",process.argv[2]).href);
    await page.addScriptTag({path:path.resolve("three.min.js")});
    const source=fs.readFileSync("perf.js","utf8"),a=source.indexOf("function emergencySave()"),b=source.indexOf("if(!guardWebGLContext()",a);
    assert(a>=0&&b>a);
    await page.addScriptTag({content:source.slice(a,b)+"\nguardWebGLContext();"});
    await page.evaluate(()=>{
      const T=THREE,g={scene:new T.Scene(),camera:new T.PerspectiveCamera(48,1,.1,100)};
      g.camera.position.z=5;
      const canvas=document.getElementById("c");
      g.renderer=new T.WebGLRenderer({canvas});g.renderer.setSize(160,160);window.__g=g;
      // No incidental background work in this focused test.
      window.requestAnimationFrame=()=>1;window.setInterval=()=>1;
    });
    for(const f of ["mem-diet.js","draw-gate.js","static-batch.js"])await page.addScriptTag({path:path.resolve(f)});
    const checks=await page.evaluate(async()=>{
      const T=THREE,{scene,camera,renderer:r}=__g,canvas=r.domElement,gl=r.getContext(),rows=[];
      const listen=(o,k)=>new Promise((ok,fail)=>{
        const timeout=setTimeout(()=>fail(Error("no "+k)),18000);
        o.addEventListener(k,()=>{clearTimeout(timeout);ok();},{once:true});
      });
      const origin=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xff8844}));
      scene.add(origin);
      const stats=()=>[gl.getError(),r.info.render.calls];
      const side=new T.Scene(),other=new T.WebGLRenderer();other.setSize(32,32);
      let external=0,instances=0;
      const counts=[];
      for(let loss=0;loss<2;loss++){
        const objects=[];
        for(const k of ["mesh","noBatch","instanced","line","points"]){
          const g=new T.BoxGeometry(.55,.55,.55),m=new T.MeshBasicMaterial();
          const o=k==="line"?new T.Line(g,new T.LineBasicMaterial()):k==="points"?new T.Points(g,new T.PointsMaterial({size:.01})):
            k==="instanced"?new T.InstancedMesh(g,m,2):new T.Mesh(g,m);
          if(k==="noBatch")o.userData.noBatch=true;
          o.position.set(-1+objects.length*.5,.65,0);o.name=k;
          scene.add(o);objects.push(o);
          if(o.isInstancedMesh)o.addEventListener("dispose",()=>{instances++;});
          g.addEventListener("dispose",()=>{external++;});
        }
        const mirror=new T.Mesh(objects[1].geometry,new T.MeshBasicMaterial());
        side.add(mirror);other.render(side,camera);
        r.render(scene,camera);rows.push(["initial",...stats()]);
        const ext=gl.getExtension("WEBGL_lose_context");
        const lost=listen(canvas,"webglcontextlost");ext.loseContext();await lost;
        const back=listen(canvas,"webglcontextrestored");await new Promise(f=>setTimeout(f,180));ext.restoreContext();await back;
        r.render(scene,camera);rows.push(["restored",...stats()]);
        other.render(side,camera);
        const during=other.info.memory.geometries;
        side.remove(mirror);
        for(const o of objects){
          scene.remove(o);
          if(o.isInstancedMesh){o.dispose();rows.push(["instance-data",...stats()]);}
          o.geometry.dispose();rows.push([o.name,...stats()]);
          o.material.dispose();rows.push([o.name+" material",...stats()]);
        }
        r.render(scene,camera);
        counts.push([during,other.info.memory.geometries,other.getContext().getError()]);
        mirror.material.dispose();
        const p=new Uint8Array(4);gl.readPixels(80,80,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
        rows.push(["survivor",...stats(),p[0]]);
      }
      other.dispose();return {rows,external,instances,counts};
    });
    console.log(JSON.stringify({checks,errors:errors.slice(0,5)}));
    assert(checks.rows.every(row=>row[1]===0));
    assert(checks.rows.filter(row=>row[0]==="survivor").every(row=>row[2]>0&&row[3]>80));
    assert.deepEqual(checks.counts,[[1,0,0],[1,0,0]]);
    assert.equal(checks.external,10);assert.equal(checks.instances,2);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
