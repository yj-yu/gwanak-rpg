// node tests/run.js tests/texture-variant.js
// Two copies of one Three source can share a handle, or differ by sampler.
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
      if(!(initial<9))throw Error("compression self-test failed");
      const img=document.createElement("canvas");img.width=img.height=256;
      const ctx=img.getContext("2d");
      const fill=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,img.width,img.height);};
      fill("#c9391f");
      const a=new THREE.CanvasTexture(img),b=a.clone();
      b.wrapS=THREE.RepeatWrapping;
      r.initTexture(a);r.initTexture(b);
      const handle=t=>r.properties.get(t).__webglTexture;
      const x=handle(a),y=handle(b);
      if(!x||!y||x===y||a.source!==b.source)throw Error("expected two sampler variants");
      for(let i=0;i<600&&(!p.packed.has(x)||!p.packed.has(y));i++)await frame();
      const before=[p.packed.has(x),p.packed.has(y),gl.getError()];
      const pixel=t=>{const v=Array.from(p.read(t,256,256,false).subarray(0,4));r.resetState();return v;};
      const original=pixel(y);
      // This copy has no renderer entry yet. Only x is about to change.
      fill("#126ed0");
      const copy=a.clone();r.initTexture(copy);
      const after=[p.packed.has(x),p.packed.has(y),gl.getError()];
      const match=x===handle(copy),data=pixel(x),other=pixel(y);
      fill("#458623");b.needsUpdate=true;r.initTexture(b);
      const changed=pixel(y),kept=pixel(x),last=gl.getError();
      return {kind,match,before,after,original,data,other,changed,kept,last};
    });
    console.log(JSON.stringify({info,errors:errors.slice(0,6)}));
    if(info.unsupported){console.log("SKIP no BC7 or ASTC support");return;}
    assert.deepEqual(info.before,[true,true,0]);
    assert(info.match);assert.deepEqual(info.after,[false,true,0]);
    assert.deepEqual(info.data,[18,110,208,255]);
    assert.deepEqual(info.other,info.original);
    assert.deepEqual(info.changed,[69,134,35,255]);
    assert.deepEqual(info.kept,info.data);assert.equal(info.last,0);
    assert.deepEqual(errors,[]);
    console.log("PASS: upload to one sampler preserves the other packed texture");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
