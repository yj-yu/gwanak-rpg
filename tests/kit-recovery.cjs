// node tests/kit-recovery.cjs
// Load the real roof kit and interrupt both stages of its deferred warm-up.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib"),T=require("../three.min.js");
const code=fs.readFileSync("kit.js","utf8");
const roof=z.gunzipSync(fs.readFileSync("kit/roof-more.kit.gz"));
async function test(during,md){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),cv=new EventTarget(),jobs=[],warnings=[];
  let n=0,dead=false,time=0,gen=0,checks=0,stale=0,props=new Map(),lookups=0;
  const gl={isContextLost:()=>dead,getExtension:()=>{lookups++;return gen&&!md?null:{gen};}};
  const r={capabilities:{isWebGL2:true},domElement:cv,getContext:()=>gl,
    getRenderTarget(){},setRenderTarget(){},properties:{get(m){return props.get(m)||{};}},
    compile(group){
      n++;if(dead||world.__gwCtxLost)throw Error("compile during loss");
      const ticket=gen;
      for(const o of group.children)props.set(o.material,{currentProgram:{isReady(){
        if(ticket!==gen||dead||world.__gwCtxLost)stale++;
        checks++;
        return gen>0;
      }}});
    }};
  const world={THREE:T,__g:{renderer:r,camera,scene}};
  new Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch","console",code)(
    world,{href:"https://local.invalid/",search:"?gfx=low"},{},{now:()=>time},
    (fn,ms)=>jobs.push({fn,at:time+ms}),()=>{},()=>{},
    async()=>({ok:true,arrayBuffer:async()=>roof.buffer.slice(roof.byteOffset,roof.byteOffset+roof.byteLength)}),
    {warn:(...args)=>warnings.push(args),log(){}});
  const f=await world.Kit.load("roof-more");assert.ok(f);
  function step(){jobs.sort((a,b)=>a.at-b.at);const t=jobs.shift();time=t.at;t.fn();}
  function drain(){for(let i=0;jobs.length&&i<110;i++)step();assert.equal(jobs.length,0);}
  if(during){step();assert.equal(n,1);assert.equal(checks,1);}
  dead=world.__gwCtxLost=true;
  cv.dispatchEvent(new Event("webglcontextlost"));
  if(during!==2){
    if(!during)dead=false; // Restored by the driver while the geometry backup is still being read.
    drain();
    assert.equal(n,+!!during,"no compile until the game itself has restored the renderer");
    assert.equal(stale,0);
    assert.equal(f.shown||false,false);
  }
  gen++;props=new Map();dead=world.__gwCtxLost=false;
  cv.dispatchEvent(new Event("webglcontextrestored"));drain();
  assert.equal(n,1+ +!!during);
  assert.equal(stale,0,"the old pending program must not be polled");
  assert.equal(warnings.length,0);
  assert.equal(lookups,2);
  assert.equal(f.stage.md?.gen,md?1:undefined);
  assert.equal(!!f.mat.defines.KIT_MD,md);
  assert.equal(f.shown,true);
  assert.equal(scene.children.filter(o=>o===f.mesh).length,1);
}
(async()=>{for(const phase of [0,1,2])for(const md of [true,false])await test(phase,md);
 console.log("PASS 6 Kit warm-up interruptions, with and without restored multi-draw");})().catch(e=>{console.error(e);process.exitCode=1;});
