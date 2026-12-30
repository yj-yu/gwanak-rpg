// node tests/room-atlas.cjs
// Check actual indoor packs, including late props and a second visit.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict"),THREE=require("../three.min.js");
const source=n=>fs.readFileSync(require.resolve("../"+n+".js"),"utf8");
const noop=()=>{},idle=f=>f(),requests=[],images=[],uploads=[];
const window={THREE,requestIdleCallback:idle},location={href:"https://local.invalid/",search:"?gfx=low&roombake=0"};
const fetch=async url=>{
  const name=new URL(url).pathname.split("/").at(-1);
  if(name.endsWith(".kit.gz")){
    const buf=z.gunzipSync(fs.readFileSync(__dirname+"/../kit/"+name));
    return {ok:true,arrayBuffer:async()=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)};
  }
  assert.match(name,/-atlas\.webp$/);
  requests.push(name);return {blob:async()=>name};
};
const decode=async src=>{
  const im={src,width:512,height:256,closed:0,close(){this.closed++;}};
  images.push(im);return im;
};
const renderer={getContext:()=>({getExtension:()=>null,isContextLost:()=>false}),initTexture:t=>uploads.push(t)};
Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch","createImageBitmap","requestIdleCallback",source("kit"))(
  window,location,{},performance,noop,noop,noop,fetch,decode,idle);
Function("window","location","document","Kit","fetch",source("rooms-look"))(window,location,{},window.Kit,fetch);
const tick=()=>new Promise(done=>setImmediate(done));
async function prepare(name){
  const pre=await window.RoomLook.prepare({kits:[name]},renderer,true);
  assert(pre.stage.family(name));
  return [pre.stage,pre.stage.batch(name)];
}
(async()=>{
  const pack="indoor-small",image=pack+"-atlas.webp";
  const [a,b]=await prepare(pack);
  const i=b.put("mug",0,0,0);
  b.put("papers",1,0,0);a.mount();await tick();
  assert.deepEqual(requests,[],"props without artwork");
  b.set(i,0,0,1,{});b.hide(i);b.hide(i,false);await tick();
  assert.equal(requests.length,0);
  const [c,d]=await prepare(pack);
  const j=d.put("laptop",0,0,0);d.hide(j);c.mount();await tick();
  assert.deepEqual(requests,[image],"also prepare initially hidden props");
  assert.equal(a.family(pack).uA.value,null);
  b.set(i,1,0,1,{},"laptop");b.put("laptop",0,0,0);await tick();
  assert.deepEqual(requests,[image,image],"one upload after changing IDs");
  assert.notEqual(a.family(pack).uA.value,c.family(pack).uA.value);
  c.dispose();a.dispose();
  const [e,f]=await prepare(pack);
  f.put("backpack",0,0,0);e.mount();await tick();
  assert.equal(requests.length,2);
  f.put("laptop",0,0,0);await tick();
  assert.equal(requests.length,3,"first late addition");
  e.dispose();
  const [g,h]=await prepare("indoor-door");
  h.put("door-steel-in",0,0,0);g.mount();await tick();
  assert.equal(requests.length,3);
  h.put("door-wood",0,0,1);await tick();g.dispose();
  assert.equal(requests[3],"indoor-door-atlas.webp");
  assert.equal(uploads.length,4);assert.equal(images.length,4);
  assert(images.every(b=>b.closed===1));
  console.log("ok room atlases, initial, deferred, hidden, replaced and shared sources");
})().catch(e=>{console.error(e);process.exitCode=1;});
