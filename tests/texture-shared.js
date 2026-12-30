// node tests/run.js tests/texture-shared.js
// Copies sharing a WebGL handle should occupy one slot in the packer.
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
      window.__lean=window.__isMobile=true;
      window.__g={renderer:r,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera()};
    });
    await page.addScriptTag({path:path.resolve("mem-diet.js")});
    await page.waitForFunction(()=>window.TexPack&&(!TexPack.kind||TexPack.stats.test!==undefined),null,{timeout:30000});
    const info=await page.evaluate(async()=>{
      const p=TexPack,r=__g.renderer,gl=r.getContext(),c=gl.canvas;
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const initial=p.stats.test,kind=p.kind;
      if(!kind)return {unsupported:true};
      if(!(initial<9))throw Error("compression self-test failed");
      const img=document.createElement("canvas");img.width=img.height=256;
      const ctx=img.getContext("2d");
      const fill=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,img.width,img.height);};
      fill("#c9391f");
      const a=new THREE.CanvasTexture(img),clones=[a,a.clone(),a.clone(),a.clone()],alt=a.clone();
      alt.wrapS=THREE.RepeatWrapping;
      const textures=[...clones,alt],handle=t=>r.properties.get(t).__webglTexture;
      const uploads=[],pack=gl.bufferData;
      gl.bufferData=function(target,data,...args){
        if(target===gl.PIXEL_PACK_BUFFER)uploads.push(data);
        return pack.call(this,target,data,...args);
      };
      let peak=0,checks=0;
      const step=p.step;
      p.step=function(...args){
        peak=Math.max(peak,p.jobs.length-new Set(p.jobs.map(j=>j.tex)).size);checks++;
        return step.apply(this,args);
      };
      for(const t of textures)r.initTexture(t);
      const x=handle(a),y=handle(alt);
      if(!x||!y||x===y||clones.some(t=>handle(t)!==x))throw Error("unexpected handles");
      for(let i=0;i<700&&(p.jobs.length||!p.packed.has(x)||!p.packed.has(y));i++)await frame();
      const output=[p.packed.get(x)?.bytes,p.packed.get(y)?.bytes];
      const pixel=t=>{const v=Array.from(p.read(t,256,256,false).subarray(0,4));r.resetState();return v;};
      const left=pixel(x),right=pixel(y);
      a.dispose();
      fill("#126ed0");
      clones[1].needsUpdate=true;r.initTexture(clones[1]);
      const shared=pixel(handle(clones[3])),other=pixel(y),now=p.stats.n;
      alt.needsUpdate=true;r.initTexture(alt);
      const last=p.stats.n,err=gl.getError();
      for(const t of textures.slice(1))t.dispose();
      return {kind,checks,peak,uploads,output,left,right,shared,other,now,last,err};
    });
    console.log(JSON.stringify({info,errors:errors.slice(0,6)}));
    if(info.unsupported){console.log("SKIP no BC7 or ASTC support");return;}
    assert.equal(info.err,0);assert.deepEqual(errors,[]);
    assert(info.checks>0&&info.output.every(n=>n>0));
    assert.deepEqual(info.left,info.right);assert.deepEqual(info.other,info.right);
    assert.deepEqual(info.shared,[18,110,208,255]);
    assert.equal(info.peak,0,"duplicate jobs for one handle");
    assert.deepEqual(info.uploads,info.output);
    assert.equal(info.now,1);assert.equal(info.last,0);
    console.log("PASS one compression per shared handle with independent updates");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
