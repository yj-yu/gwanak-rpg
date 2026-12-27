// node tests/picture-pressure.cjs
// One disk transaction at a time. A skipped source must not spend the
// slot of the next real picture. Keep the longer gaps while moving.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const i=src.indexOf("function letGo("),j=src.indexOf("async function savePicture(",i);
assert(i>0&&j>i);
function fixture(){
  return new Function(`
    const TIGHT=true,filling=false,V={db:{},picture:0},live=x=>!!x,resident={},gl={isContextLost:()=>false};
    const R={properties:{get:t=>t}},held=new WeakSet(),watching=new WeakMap(),ctxOf=new WeakMap();
    const API={};
    ${src.slice(src.indexOf("const heap=[],kept="),src.indexOf("const again=new WeakSet()"))}
    class HTMLCanvasElement{}
    let beat=0,pixAt=-1000,moving=false,finish;
    const still=()=>!moving;
    const commits=[],starts=[];
    function savePicture(d){
      if(finish)throw Error("overlapping work");
      starts.push(beat);
      return new Promise(ok=>{finish=()=>{finish=null;ok("ok")};});
    }
    const drop1=()=>commits.push(beat);
    ${src.slice(i,j)}
    return {V,starts,commits,step(n,move=false){beat=n;moving=move;},
      tile(timing){
        const d=Object.assign(new HTMLCanvasElement(),{width:741,height:1024}),r={n:1,done:true},tex={};
        ctxOf.set(d,{});
        if(timing==="before")API.keep(d);
        letGo(r,{source:{data:d},version:1,__webglTexture:tex},tex,{f:0x8058,w:d.width,h:d.height,d:1});
        if(timing==="during")API.keep(d);
        return r;
      },
      submit(w=128,h=128,K=Uint8Array){
        const d={width:w,height:h,data:new K(w*h*4)},r={n:1,done:true},tex={};
        letGo(r,{source:{data:d},version:1,__webglTexture:tex},tex,{f:0x8058,w,h,d:1});
        return r;
      },
      async commit(){finish?.();await Promise.resolve();}
    };
  `)();
}
(async()=>{
  const m=fixture();
  m.tile("before");assert.equal(m.starts.length,0);
  m.tile("during");await m.commit();assert.equal(m.commits.length,0);
  m.step(4);m.tile("other");await m.commit();assert.deepEqual(m.commits,[4]);
  const h=fixture();
  for(let i=0;i<120;i++){h.step(i);h.submit();h.submit();await h.commit();}
  console.log("stationary 120 frames",h.starts.length);
  assert(h.starts.length>=40&&h.starts.length<=60);
  assert.equal(h.commits.length,h.starts.length);
  for(let i=1;i<h.starts.length;i++)assert(h.starts[i]-h.starts[i-1]>=2);
  const p=fixture();
  assert(p.submit(128,128,Float32Array).done);
  assert(p.submit().wait);
  for(let i=1;i<=11;i++){p.step(i);assert(!p.submit().done);}
  assert.equal(p.V.picture,1);
  await p.commit();p.step(12);
  assert(p.submit().wait);
  const w=fixture();
  for(let i=0;i<120;i++){
    w.step(i,true);w.submit(1024,128);await w.commit();
  }
  assert.deepEqual(w.starts,[0,60]);
  w.step(150,true);assert(!w.submit(1024,512).done);
  w.step(151);assert(w.submit(1024,512).wait);await w.commit();
  console.log("PASS: no concurrent picture writes, movement budget preserved");
})().catch(e=>{console.error(e);process.exitCode=1});
