// node --expose-gc tests/retired-memory.cjs
// The memory HUD should describe live canvases and attributes. Use a fake
// registry to check every cancellation, then the real GC for weak ownership.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function cut(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);
}
function fixture(reg){
  return new Function("reg",`
    const ST={canvas:0,geo:0},pics=new Set(),slim=new WeakMap(),LEAN=true,zOf=new WeakMap();
    const seenA=new WeakMap(),now=()=>0,gl={isContextLost:()=>false};
    const CP={},XP={},CT={},XT={},held=new Map(),ctxOf=new WeakMap(),KEEP=[];
    const backT=new WeakMap(),hold=()=>()=>released++;
    let released=0,filling=false;
    ${cut("const releaseCanvas=","/* 어느 텍스처")}
    ${cut("function wakeA(","for(const P of [BA,IB]")}
    ${cut("function unpackA(","const req=")}
    function picture(){
      const c={width:512,height:256},x={getTransform:()=>null};
      ctxOf.set(c,x);
      if(!freeze(c,{tex:{}}))throw Error("freeze");
      held.delete(c);
    }
    function shape(packed){
      const o={array:new Uint8Array(65536),version:1};
      slimA(o,null,packed?null:()=>released++,packed);
      return o;
    }
    return {ST,all,pics,shape,picture,released:()=>released};
  `)(reg);
}
function churn(h){
  for(let i=0;i<32;i++){
    h.picture();
    h.shape(0);h.shape(4096);
    const active=h.shape(4096);active.array=new Uint8Array(12);
    const backup=h.shape(0);assert.equal(backup.array.length,65536);
  }
  assert.equal(h.all.size,32,"only the backed attributes need disk restoration");
  assert.equal(h.pics.size,32);
}
function verify(h){
  const {ST,all,pics}=h;
  console.log(ST,"callbacks",h.released(),"backups",all.size,"pictures",pics.size);
  for(const k of ["canvas","geo","fold","foldTo"])assert.equal(ST[k],0,k);
  assert.equal(all.size+pics.size,0);assert.equal(h.released(),96);
}
(async()=>{
  const callbacks=new Map(),h=fixture({
    register(target,release,key){callbacks.set(key,release);},
    unregister(key){return callbacks.delete(key);}
  });
  churn(h);for(const fn of callbacks.values())fn();verify(h);
  if(global.gc){
    const live=fixture(new FinalizationRegistry(fn=>fn()));
    churn(live);
    for(let i=0;i<30;i++){await new Promise(next=>setImmediate(next));global.gc();}
    verify(live);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
