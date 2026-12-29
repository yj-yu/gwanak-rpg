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
    function damaged(recovered){
      const a=shape(0),s=slim.get(a);
      s.ref={deref:()=>undefined};
      let reads=0;
      s.read=()=>{
        if(++reads>1&&recovered)return recovered;
        throw Error("Incomplete geometry backup");
      };
      return a;
    }
    function note(){}
    return {ST,all,pics,shape,picture,damaged,released:()=>released};
  `)(reg);
}
function sharedAccessors(){
  const h=fixture(null),a=h.shape(4096),b=h.shape(0);
  const get=o=>Object.getOwnPropertyDescriptor(o,"array");
  const left=get(a),right=get(b);
  assert.equal(left.get,right.get,"shared getter");
  assert.equal(left.set,right.set,"shared setter");
  assert(left.enumerable&&left.configurable);
  // Replacing a backed attribute must not read it, release a sibling,
  // or release its own database slot a second time.
  const raw=new Uint16Array([4,5,6]);
  b.array=raw;
  assert(get(b).writable&&get(b).value===raw);
  assert.equal(h.released(),1);
  b.array=raw;
  assert.equal(h.released(),1);
  assert.equal(h.all.size,0);
  assert.equal(h.ST.geo,65536);
  assert.equal(h.ST.fold,65536);
  assert.equal(a.array.length,65536);
  assert(get(a).writable&&!get(a).get);
  assert.equal(h.ST.geo+h.ST.fold+h.ST.foldTo,0);
}
{
  const h=fixture(null),a=h.damaged();
  assert.throws(()=>a.array,/Incomplete geometry backup/);
  assert.throws(()=>a.array,/Incomplete geometry backup/,"lost the backing record after the first read failed");
  assert.equal(h.all.size,1);
  a.array=new Uint8Array(1);
  assert.equal(h.all.size,0);assert.equal(h.released(),1);assert.equal(h.ST.geo,0);
}
{
  const h=fixture(null),data=new Uint8Array(65536);data[65535]=73;
  const a=h.damaged(data);
  assert.throws(()=>a.array,/Incomplete geometry backup/);
  assert.equal(h.ST.geo,data.byteLength);
  assert.equal(h.released(),0);
  assert.equal(a.array,data,"retry should restore the original bytes");
  assert.equal(a.array[65535],73);
  assert.equal(h.ST.geo,0);
  assert.equal(h.all.size,0);
  assert.equal(h.released(),1);
}
sharedAccessors();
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
