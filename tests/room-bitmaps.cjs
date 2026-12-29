// node tests/room-bitmaps.cjs
// Decode each surface once with the same target dimensions as two-step resizing.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const T=require("../three.min.js"),win={THREE:T};
const uploads=require("./_room-uploads.cjs")(T);
const shape=new WeakMap(),calls=[];
const env={window:win,document:{},URL,URLSearchParams,console,location:{href:"https://game.local/",search:""},
  fetch:async url=>{
    const file=fs.readFileSync(require.resolve("../tex/in/"+url.split("/").at(-1)));
    assert.equal(file.toString("ascii",12,16),"VP8 ");
    const b=new Blob([file]);
    shape.set(b,[file.readUInt16LE(26),file.readUInt16LE(28)]);
    return {blob:async()=>b};
  },
  createImageBitmap:async(b,o)=>{
    const [w,h]=shape.get(b),width=o.resizeWidth||w,height=o.resizeHeight||h;
    calls.push([w,h,width,height,o.resizeQuality]);
    return {width,height,close(){this.width=this.height=0;}};
  }};
vm.runInNewContext(fs.readFileSync(require.resolve("../rooms-look.js"),"utf8"),env);
const look=win.RoomLook;
async function run(low){
  calls.length=0;
  const names=look.surfaces.filter(n=>n!=="glass-frost");
  const c={def:{}},r={scene:new T.Scene()};
  look.tools(c,r,null,low);
  for(const n of names)c.surf(n);
  look.finish(r,c.def,low);
  await r.ready;
  assert.equal(uploads.pending(),0,"room surfaces queued on the outdoor renderer");
  look.release(r);
  const textures=names.length*(low?1:2);
  console.log({low,textures,decodes:calls.length,pixels:calls.reduce((s,[,,w,h])=>s+w*h,0)});
  assert.equal(calls.length,textures);
  for(const [w,h,dw,dh,q] of calls){
    const resize=low&&w>512;
    assert.equal(dw,resize?512:w);assert.equal(dh,resize?Math.round(h*512/w):h);
    assert.equal(q,resize?"medium":undefined);
  }
}
// CanvasTexture signals an update from its constructor. Apply the same
// ownership rule to indoor drawings and any subsequent noticeboard edits.
function signs(){
  const src=fs.readFileSync(require.resolve("../rooms.js"),"utf8");
  const start=src.indexOf("tex(w,h,draw,"),end=src.indexOf("add(m,x,y,z,",start);
  assert(start>0&&end>start);
  const doc={createElement:()=>({getContext:()=>({})})};
  const make=Function("window","TH","document","def","low",
    "return ({"+src.slice(start,end)+"}).tex;")({MemDiet:uploads},T,doc,{batch:true},true);
  let paints=0;
  const sign=make(640,512,()=>paints++,2,3),v=sign.version;
  assert(sign.isCanvasTexture&&v>0);
  assert.equal(paints,1);assert.deepEqual(sign.repeat.toArray(),[2,3]);
  assert.equal(uploads.tries(sign),0,"indoor canvas leaked to campus renderer");
  sign.needsUpdate=true;
  assert.equal(sign.version,v+1);
  assert.equal(uploads.tries(sign),0);
  assert.equal(uploads.pending(),0);
  const other=new T.CanvasTexture({width:640,height:512});
  assert.equal(uploads.tries(other),1,"campus canvas should still be prefetched");
  sign.dispose();other.dispose();
}
(async()=>{
  await run(false);await run(true);
  signs();
  for(const b of [new Blob(),new Blob([new Uint8Array(30)]),{slice(){throw Error("no slice");}}]){
    assert.equal(await look.resizeHint(b,512,"medium"),undefined);
  }
  const panorama=new Blob([fs.readFileSync(require.resolve("../tex/view/8a-day.webp"))]);
  const hint=await look.resizeHint(panorama,2048,"high");
  assert.deepEqual({...hint},{resizeWidth:2048,resizeHeight:342,resizeQuality:"high"});
  assert.equal(await look.resizeHint(panorama,4096,"high"),undefined);
})().catch(e=>{console.error(e);process.exitCode=1;});
