// node tests/run.js tests/texture-scratch.js
// Compare the compressed output on the same device, including wide and tall jobs.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await b.newPage({viewport:{width:360,height:720}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/INVALID_|[Ww]ebGLProgram|out of bounds/i.test(m.text()))errors.push(m.text().slice(0,140));});
    const result=await page.evaluate(async src=>{
      const run=async lean=>{
        const gl=document.createElement("canvas").getContext("webgl2");
        if(!gl)throw Error("missing WebGL2");
        const env={__lean:lean,WebGL2RenderingContext,document:new EventTarget()},frames=new Set(),images=new Map();
        const capture=(k,observe)=>{
          const method=gl[k];
          gl[k]=function(...a){const r=method.apply(this,a);observe(r,...a);return r;};
        };
        let clock=0,cleanup,draws=0;
        capture("createFramebuffer",f=>frames.add(f));
        capture("deleteFramebuffer",(_,f)=>frames.delete(f));
        capture("texStorage2D",(_,t,n,f,w,h)=>{
          if(f===gl.RGBA32UI&&h>1)images.set(gl.getParameter(gl.TEXTURE_BINDING_2D),[w,h]);
        });
        capture("deleteTexture",(_,t)=>images.delete(t));
        capture("drawArrays",()=>draws++);
        Function("window","setInterval","performance",src)(env,fn=>{cleanup=fn;},{now:()=>clock});
        const p=env.TexPack,frame=()=>new Promise(r=>requestAnimationFrame(r));
        if(!p.start(gl))return null;
        for(let i=0;!p.ready();i++){if(i>=300)throw Error("compile");await frame();}
        const test=await p.selftest(async()=>{p.step(16384);await frame();});
        if(!test.ok)throw Error("selftest "+JSON.stringify(test));
        const cases=[],suspended=[];
        const hide=hidden=>{
          env.document.hidden=hidden;
          env.document.dispatchEvent(new Event("visibilitychange"));
          suspended.push([images.size,frames.size,p.jobs.length]);
        };
        const sample=async(w,h)=>{
          const t=gl.createTexture(),pixels=new Uint8Array(w*h*4);
          for(let i=0;i<pixels.length;i++)pixels[i]=(i&3)===3?255:(i*67+(i>>5))&255;
          gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
          const job=p.pack({tex:t,w,h});draws=0;
          for(let i=0;p.jobs.length;i++){
            if(i>400)throw Error("queue");
            p.step(w===256?4096:16384);
            // Suspend between two slices. Earlier rows are in the job buffer.
            if(i===0&&w===256&&h===1024){hide(false);hide(true);hide(false);}
            await frame();
          }
          const bytes=await job,calls=draws,data=p.read(t,w,h,false);
          let hash=0;
          for(const x of data)hash=(Math.imul(hash,31)+x)>>>0;
          gl.deleteTexture(t);
          cases.push({w,h,calls,bytes,hash,scratch:[...images.values()],error:gl.getError()});
        };
        await sample(512,512);await sample(1024,32);await sample(256,1024);await sample(1536,16);
        clock=7000;cleanup();
        const idle=[images.size,frames.size];
        await sample(96,96);
        hide(true);hide(true);
        return {kind:p.kind,cases,idle,suspended};
      };
      const a=await run(false);if(!a)return null;
      return [a,await run(true)];
    },fs.readFileSync("tex-pack.js","utf8"));
    if(!result){console.log("SKIP no BC7 or ASTC");return;}
    const [a,d]=result;
    console.log(JSON.stringify(result));
    assert.deepEqual(errors,[]);
    assert.equal(a.kind,d.kind);
    for(const [i,q] of d.cases.entries()){
      const ref=a.cases[i];
      assert.equal(q.error,0);assert.equal(ref.error,0);
      assert(q.bytes>0&&q.hash&&q.calls>0&&q.scratch.length===1);
      for(const k of ["bytes","hash","calls"])assert.equal(q[k],ref[k],k);
      const [[w,h]]=q.scratch;
      assert(w>=q.w/4&&h>=Math.min(q.h/4,256));
      if(i===0||i===4)assert(w*h*16<=262144,"small scratch");
      if(i<=2)assert(w*h*16<=1048576,"phone scratch");
    }
    assert.deepEqual(a.idle,[0,0]);assert.deepEqual(d.idle,[0,0]);
    assert(d.cases[2].calls>=4,"resume while rows are still pending");
    assert.deepEqual(a.suspended,[[1,1,1],[1,1,1],[1,1,1],[1,1,0],[1,1,0]]);
    assert.deepEqual(d.suspended,[[1,1,1],[0,0,1],[0,0,1],[0,0,0],[0,0,0]]);
    console.log("PASS compressed pixels, idle and hidden release, resume mid-texture");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
