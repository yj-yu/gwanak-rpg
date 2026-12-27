// node --expose-gc tests/canvas-storage.cjs
// A standalone 2D sketch has no Three.Source that could recreate it after GL loss.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);return src.slice(i,j);
}
function fixture(){
  return new Function(`
    const window={},TIGHT=true,LEAN=true,fast=false,reg=new FinalizationRegistry(fn=>fn());
    const backT=new WeakMap(),ST={canvas:0,thaw:0},V={q:[],n:0,bytes:0,bad:0,back:0},SID="phone";
    const blobs=new Map(),pending=[],gl={isContextLost:()=>false,createTexture:()=>({}),deleteTexture(){}};
    let resident=new WeakSet(),clock=0,packing=0,packOK=true,li=0,list=[];
    const now=()=>clock,still=()=>true,guarded=()=>{},TexPack={pack:async()=>1};
    const slim=new WeakMap(),all=new Set(),recs=[],note=()=>{},req=v=>Promise.resolve(v);
    class Node{}class Element extends Node{}
    class CanvasRenderingContext2D{
      constructor(c){this.c=c;this.val=77;}
      get canvas(){return this.c;}
      getImageData(a,b,w,h){return {data:new Uint8ClampedArray(w*h*4).fill(this.val)};}
      putImageData(d){this.val=d.data[0];}
      draw(v){this.val=v;}
      setTransform(m){this.m=m;}getTransform(){return this.m;}
    }
    class HTMLCanvasElement extends Element{
      constructor(){super();this.w=512;this.h=384;this.x=new CanvasRenderingContext2D(this);}
      get width(){return this.w;}set width(v){this.w=v;this.x.val=0;}
      get height(){return this.h;}set height(v){this.h=v;this.x.val=0;}
      getContext(){return this.x;}
    }
    class ImageData{constructor(data,width,height){Object.assign(this,{data,width,height});}}
    V.db={transaction(){
      const tx={objectStore:()=>({get:key=>blobs.get(key),put:(bytes,key)=>{
        assertBound(bytes.buffer.byteLength);const copy=bytes.slice();
        pending.push((ok=true)=>{if(ok){blobs.set(key,copy);tx.oncomplete();}else tx.onabort();});
      }})};return tx;
    }};
    function assertBound(size){if(size>524288)throw Error("large snapshot");}
    ${part("const hold=", "/* 가벼운 기기: 그림")}
    ${part("const cans=", "/* ───────── 텍스처 살피기")}
    ${part("async function savePicture(", "function drop1(")}
    ${part("const VAULT_LIMIT=", "function flushV()")}
    ${part("let filling=", 'if(on("geo")||on("canvas"))addEventListener')}
    return {V,pending,pics,held,count:()=>cans.length,contains:c=>cans.some(e=>e.r.deref()===c),
      compress:v=>{packOK=v;},cool:c=>{clock+=7000;cold();},cp:CP,xp:XP,
      make(){const c=new HTMLCanvasElement();c.getContext("2d").setTransform(11);return c;},
      restore(){resident=new WeakSet();filling=true;return refill({dispatchEvent(){}});}
    };
  `)();
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function drain(h){
  for(let i=0;i<6;i++){await tick();if(!h.pending.length)break;h.pending.shift()();}
  await tick();
}
(async()=>{
  let h=fixture(),c=h.make(),x=c.getContext("2d");
  h.cool(c);await drain(h);
  assert(h.held.has(c));assert.equal(c.width,512);assert.equal(c.height,384);
  await h.restore();console.log("restored sketches",h.V.back,"expected 1");
  assert.equal(h.V.back,1);assert.equal(h.V.bad,0);assert.equal(x.val,77);assert.equal(x.m,11);
  assert.equal(h.pics.size,0);assert(!h.held.has(c));
  for(const event of ["paint","resize","abort","loss","nodisk","oversize"]){
    h=fixture();c=h.make();x=c.getContext("2d");
    if(event==="nodisk")h.V.db=null;
    if(event==="oversize")c.width=4096;
    h.cool(c);
    if(event==="nodisk"||event==="oversize")assert.equal(h.pending.length,0);
    else{
      assert.equal(h.pending.length,1);h.pending.shift()();await tick();
      if(event==="paint")x.draw(211);
      if(event==="resize")c.width=17;
      if(event==="abort")h.pending.shift()(false);
      if(event==="loss")await h.restore();
    }
    await drain(h);
    assert(!h.held.has(c),event);assert.equal(h.pics.size,0);
    assert.equal(Object.getPrototypeOf(c),h.cp);assert.equal(Object.getPrototypeOf(x),h.xp);
    if(event==="paint")assert.equal(x.val,211);
    if(event==="resize")assert.equal(c.width,17);
  }
  h=fixture();c=h.make();h.cool(c);await drain(h);
  const ref=new WeakRef(c);c=x=null;
  if(global.gc){
    for(let i=0;i<16&&h.pics.size;i++){await tick();global.gc();await tick();}
    assert(!ref.deref(),"finalizer retained the sketch");assert.equal(h.pics.size,0);
    // Quota or missing GPU compression used to disable all cleanup of
    // dead sketch handles, even when drawing thousands of transient labels.
    for(const disk of [false,true]){
      const a=fixture(),keep=[a.make(),a.make(),a.make()];
      a.V.readOnly=!disk;a.compress(!disk);
      for(let n=0;n<10;n++){
        for(let i=0;i<512;i++)a.make();
        a.cool();await tick();global.gc();await tick();
      }
      assert.equal(a.pending.length,0);
      console.log("sketch handles after 5120 temporaries",a.count());
      assert(a.count()<800,"released records are still in the queue");
      assert(keep.every(c=>a.contains(c)),"live canvas removed");
      a.V.readOnly=false;a.compress(true);
      a.cool();await drain(a);assert(keep.some(c=>a.held.has(c)));
    }
  }
  console.log("PASS staged canvas write, interrupted draw, resize, abort, loss, quota, peak protection and release");
})().catch(e=>{console.error(e);process.exitCode=1;});
