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
(async()=>{
  await run(false);await run(true);
  for(const b of [new Blob(),new Blob([new Uint8Array(30)]),{slice(){throw Error("no slice");}}]){
    assert.equal(await look.resizeHint(b,512,"medium"),undefined);
  }
  const panorama=new Blob([fs.readFileSync(require.resolve("../tex/view/8a-day.webp"))]);
  const hint=await look.resizeHint(panorama,2048,"high");
  assert.deepEqual({...hint},{resizeWidth:2048,resizeHeight:342,resizeQuality:"high"});
  assert.equal(await look.resizeHint(panorama,4096,"high"),undefined);
})().catch(e=>{console.error(e);process.exitCode=1;});
