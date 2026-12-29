// node tests/run.js tests/kit-detail.js
// Compare the actual detail texels in separate WebGL contexts.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:320,height:200}}),errs=[];
    p.on("pageerror",e=>errs.push(e.message));
    p.on("console",m=>{if(m.type()==="error"||/INVALID_|Kit detail/.test(m.text()))errs.push(m.text().slice(0,165));});
    const url=new URL("/tests/kit.html",process.argv[2]);
    await p.route(url.href,r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Kit</title>"}));
    await p.goto(url.href);
    await p.addScriptTag({url:"/three.min.js"});
    await p.evaluate(()=>{
      window.__g={scene:new THREE.Scene(),renderer:new THREE.WebGLRenderer()};
      window.Render={tier:"high"};
    });
    await p.addScriptTag({url:"/kit.js"});
    const v=await p.evaluate(async()=>{
      const tick=()=>new Promise(done=>setTimeout(done,25));
      async function read(r,U){
        for(let i=0;!U.uKitS.value.w&&i<400;i++)await tick();
        if(!U.uKitS.value.w)throw Error("detail is not ready");
        const t=U.uKitD.value,g=r.getContext();
        r.initTexture(t);
        const a=r.properties.get(t).__webglTexture,b=g.createFramebuffer();
        g.bindFramebuffer(g.FRAMEBUFFER,b);
        const {width:w,height:h,depth:n}=t.image,px=new Uint8Array(w*h*4);
        let hash=0,sum=0;
        for(let i=0;i<n;i++){
          g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,a,0,i);
          if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error("texture missing");
          g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);
          for(let j=0;j<px.length;j++){sum+=px[j];hash=Math.imul(31,hash)+px[j]|0;}
        }
        g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(b);
        return [w,h,n,sum,hash,g.getError(),!t.image.data];
      }
      const r=__g.renderer,world=await read(r,Kit.uniforms);
      const room=()=>Kit.stage(new THREE.WebGLRenderer(),new THREE.Scene());
      const a=room(),first=await read(a.r,a.U);
      const s=Kit.stage(a.r,new THREE.Scene());
      const reuse=s.U.uKitD.value===a.U.uKitD.value;
      a.dispose();const second=await read(s.r,s.U);
      s.dispose();a.r.dispose();a.r.forceContextLoss();
      const c=room(),reentry=await read(c.r,c.U);
      const after=await read(r,Kit.uniforms);
      const canvas=r.domElement,when=k=>new Promise(done=>canvas.addEventListener(k,done,{once:true}));
      const lost=when("webglcontextlost");r.forceContextLoss();await lost;
      const restored=when("webglcontextrestored");await tick();r.forceContextRestore();await restored;
      const recovered=await read(r,Kit.uniforms),inside=await read(c.r,c.U);
      Render.tier="low";dispatchEvent(new Event("gwanak:gfx"));
      const low=[Kit.stats().detail,Kit.uniforms.uKitD.value.image.width,c.U.uKitS.value.w];
      Render.tier="mid";dispatchEvent(new Event("gwanak:gfx"));
      const toggled=await read(r,Kit.uniforms);
      c.dispose();c.r.dispose();r.dispose();
      return {world,first,second,reentry,after,recovered,inside,reuse,low,toggled};
    });
    console.log(JSON.stringify({v,errs}));
    assert(v.world[3]>0&&v.world[2]===18&&v.world[5]===0&&v.world[6]);
    for(const k of ["first","second","reentry","after","recovered","inside","toggled"])assert.deepEqual(v[k],v.world,k);
    assert(v.reuse);assert.deepEqual(v.low,[false,1,1]);assert.deepEqual(errs,[]);
    console.log("PASS: same detail in the world, overlapping rooms, reentry and restored world");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
