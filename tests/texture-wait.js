// node tests/run.js tests/texture-wait.js
// Keep actual uploads and fences. Hold back the signal for a fixed number of polls.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await b.newPage({viewport:{width:360,height:720}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/INVALID_|[Ww]ebGLProgram|out of bounds/i.test(m.text()))errors.push(m.text().slice(0,140));});
    const result=await page.evaluate(async src=>{
      const gl=document.createElement("canvas").getContext("webgl2");
      if(!gl)throw Error("missing WebGL2");
      const env={__lean:true,WebGL2RenderingContext};
      Function("window",src)(env);
      const p=env.TexPack,frame=()=>new Promise(r=>requestAnimationFrame(r));
      if(!p.start(gl))return null;
      for(let i=0;!p.ready();i++){if(i>=300)throw Error("compile");await frame();}
      const test=await p.selftest(async()=>{p.step(4096);await frame();});
      if(!test.ok)throw Error("selftest");
      const buffers=new Set(),fences=new Set();
      let queries=0,waiting=false,polls=0;
      const hook=(k,observe)=>{
        const fn=gl[k];
        gl[k]=function(...a){const v=fn.apply(this,a);observe(v,...a);return v;};
      };
      hook("createBuffer",b=>buffers.add(b));
      hook("deleteBuffer",(_,b)=>buffers.delete(b));
      hook("fenceSync",f=>fences.add(f));
      hook("deleteSync",(_,f)=>fences.delete(f));
      hook("isTexture",()=>queries++);
      const poll=gl.getSyncParameter;
      gl.getSyncParameter=function(f,k){polls++;return waiting?gl.UNSIGNALED:poll.call(this,f,k);};
      const add=()=>{
        const tex=gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        const item={tex,alive:true};
        item.done=p.pack({tex,w:128,h:128,alive:()=>item.alive});return item;
      };
      const step=n=>p.step(n,j=>!j.alive());
      const finish=async()=>{
        for(let i=0;p.jobs.length;i++){
          if(i>=300)throw Error("jobs stuck");
          step(1024);await frame();
        }
      };
      const a=add(),b=add();
      step(1024);
      if(!p.jobs[0].fence||p.jobs[1].pbo)throw Error("expected one pending draw");
      waiting=true;queries=0;
      let touched=0;
      for(let i=0;i<10;i++)if(step(0))touched++;
      const idle=queries;
      b.alive=false;step(0);
      waiting=false;await finish();
      const done=await Promise.all([a.done,b.done]),kept=p.packed.has(a.tex);
      gl.deleteTexture(a.tex);gl.deleteTexture(b.tex);
      const c=add();
      step(1024);waiting=true;c.alive=false;step(0);
      const cancelled=[p.jobs.length,buffers.size,fences.size];
      gl.deleteTexture(c.tex);
      const d=add();
      step(1024);gl.deleteTexture(d.tex);waiting=false;
      await finish();
      const e=add();step(16);gl.deleteTexture(e.tex);await finish();
      const lost=await Promise.all([c.done,d.done,e.done]);
      const group=[add(),add(),add(),add()];
      step(4096+4*64);
      if(fences.size!==4)throw Error("expected one fence per job");
      waiting=true;polls=0;
      group[2].alive=false;
      for(let i=0;i<6;i++)step(1);
      const held=[polls,buffers.size,fences.size];
      waiting=false;await finish();
      const batch=await Promise.all(group.map(t=>t.done));
      for(const item of group)gl.deleteTexture(item.tex);
      return {held,batch,idle,touched,done,kept,cancelled,lost,remaining:[p.jobs.length,buffers.size,fences.size],error:gl.getError()};
    },fs.readFileSync("tex-pack.js","utf8"));
    if(!result){console.log("SKIP no BC7 or ASTC");return;}
    console.log(JSON.stringify(result));
    assert.deepEqual(errors,[]);assert.equal(result.error,0);
    assert(result.kept);assert.equal(result.touched,0);assert.deepEqual(result.done,[16384,0]);
    for(const k of ["cancelled","lost","remaining"])assert.deepEqual(result[k],[0,0,0],k);
    assert.equal(result.idle,0,"do not query texture validity when waiting");
    assert.deepEqual(result.batch,[16384,16384,0,16384]);
    assert.deepEqual(result.held,[6,3,3],"one poll per blocked step, retire cancelled jobs");
    console.log("PASS fence waits, deferred uploads, cancellation and deleted handles");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
