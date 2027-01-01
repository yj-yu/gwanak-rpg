// node tests/run.js tests/kit-atlas-mobile.cjs
// Compare real kit textures with the stock Three.js upload, including alpha and orientation.
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const names=["facade","green","street","street-more","street-stop","street-util","yard","yard-booth","yard-green"];
async function check(b,cap){
  const p=await b.newPage({viewport:{width:360,height:740},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,120));});
  await p.route("http://game.local/atlas.html*",r=>r.fulfill({contentType:"text/html",body:'<canvas id="c"></canvas>'}));
  await p.goto(new URL("atlas.html"+(cap?"":"?mobtex=full"),process.argv[2]).href);
  await p.evaluate(n=>{
    window.__lean=window.__isMobile=true;
    window.BlackBox={safe:n===256?2:0};
  },cap);
  for(const path of ["three.min.js","mem-diet.js","kit.js"])await p.addScriptTag({url:path});
  const info=await p.evaluate(async ({names,cap})=>{
    const canvas=document.getElementById("c"),r=new THREE.WebGLRenderer({canvas}),gl=r.getContext();
    if(!r.capabilities.isWebGL2||cap&&r.capabilities.maxTextureSize!==cap)throw Error("texture limit");
    Kit.scene=new THREE.Scene();Kit.renderer=r; // kit.js polls for these at startup.
    const records=[];
    for(const name of names){
      const f=await Kit.load(name);
      if(!f?.atlas)throw Error("no atlas "+name);
      const end=performance.now()+15000;
      while(!f.uA.value){
        if(performance.now()>end)throw Error("late atlas "+name);
        await new Promise(k=>setTimeout(k,20));
      }
      const img=f.uA.value.image;
      const raw=await createImageBitmap(await (await fetch("kit/"+f.D.J.atlas)).blob(),
        {imageOrientation:"flipY",premultiplyAlpha:"none"});
      const scale=cap?Math.min(1,cap/Math.max(raw.width,raw.height)):1;
      const w=Math.floor(raw.width*scale),h=Math.floor(raw.height*scale);
      const ref=new THREE.Texture(raw);
      ref.flipY=false;ref.colorSpace=THREE.SRGBColorSpace;ref.anisotropy=8;ref.needsUpdate=true;
      const read=t=>{
        r.initTexture(t);
        const fb=gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.properties.get(t).__webglTexture,0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("incomplete "+name);
        const bytes=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);r.resetState();
        if(gl.getError()!==gl.NO_ERROR||!bytes.some(Boolean))throw Error("readback "+name);
        return bytes;
      };
      const pixels=read(ref);
      const compare=()=>{
        const next=read(f.uA.value),i=pixels.findIndex((v,i)=>v!==next[i]);
        if(i!==-1)throw Error("pixels "+name+" "+i+" "+pixels[i]+" "+next[i]);
      };
      compare();
      records.push({compare,raw:raw.width*raw.height*4,held:img.width*img.height*4,
        upload:pixels.length,ok:img.width===w&&img.height===h,name});
      raw.close();ref.dispose();
    }
    const ext=gl.getExtension("WEBGL_lose_context");
    if(!ext)throw Error("cannot check restoration");
    const when=event=>new Promise((resolve,reject)=>{
      const id=setTimeout(()=>reject(Error(event+" timeout")),10000);
      canvas.addEventListener(event,()=>{clearTimeout(id);resolve();},{once:true});
    });
    const lost=when("webglcontextlost");ext.loseContext();await lost;
    await new Promise(k=>setTimeout(k,150));
    const restored=when("webglcontextrestored");ext.restoreContext();await restored;
    for(const o of records)o.compare();
    const sum=k=>records.reduce((a,v)=>a+v[k],0);
    return {cap,count:records.length,original:sum("raw"),retained:sum("held"),uploaded:sum("upload"),
      restored:true,oversize:records.filter(x=>!x.ok).map(x=>x.name)};
  },{names,cap});
  await p.close();
  console.log(JSON.stringify(info));
  assert.deepEqual(errors,[]);
  assert.deepEqual(info.oversize,[]);
  assert.equal(info.retained,info.uploaded);
}
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{for(const cap of [512,256,0])await check(b,cap);}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
