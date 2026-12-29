// node tests/room-vista.cjs
// A room owns both views from its window, including an incomplete pair.
"use strict";
const T=require("../three.min.js"),fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const uploads=require("./_room-uploads.cjs")(T);
const win={THREE:T},sizes=new WeakMap(),views=[],warnings=[];
let fail=false,night;
const env={window:win,document:{},location:{href:"https://game.local/",search:""},URL,URLSearchParams,
  console:{warn:(...a)=>warnings.push(a[0])},
  fetch:async url=>{
    const day=url.includes("-day.");
    if(!day&&night)await night;
    const b=new Blob([fs.readFileSync(require.resolve("../tex/view/"+url.split("/").at(-1)))]);
    sizes.set(b,day?[4096,683]:[1536,256]);
    return {ok:day||!fail,blob:async()=>b};
  },
  createImageBitmap:async (b,o)=>{
    const [w,h]=sizes.get(b),im={width:o.resizeWidth||w,height:o.resizeHeight||h,closed:0,close(){this.closed++;}};
    views.push(im);return im;
  }};
const src=f=>fs.readFileSync(f,"utf8");
vm.runInNewContext(src(require.resolve("../rooms-look.js")),env);
vm.runInNewContext(src(require.resolve("../kwanjeong-vista.js")),env);
const file=src(require.resolve("../rooms.js"));
const dispose=Function("window",file.slice(file.indexOf("function dispose(r)"),file.indexOf("function prepareActor("))+"\nreturn dispose;")(win);
const settle=()=>new Promise(ok=>setImmediate(ok));
async function check(low,early,missing,delay=false){
  let resume;
  if(delay)night=new Promise(ok=>{resume=ok;});
  fail=missing;views.length=warnings.length=0;
  const scene=new T.Scene();
  win.RoomView({TH:T,low,scene,anim(){}},{day:1,dusk:0,rain:0,hour:14},"8a");
  const land=scene.children.map(o=>o.material).find(m=>m.uniforms?.dayPic);
  assert(land);
  if(delay){
    await settle();await settle();
    assert.equal(views.length,1);
    assert.equal(views[0].closed,0);
    if(early)dispose({scene});
    if(early)assert.equal(views[0].closed,1);
    night=null;resume();
  }else if(early)dispose({scene});
  await settle();await settle();
  assert.equal(uploads.pending(),0,"window images queued as outdoor textures");
  if(!early){
    if(!missing){
      const pic=land.dayPic.image;
      assert.deepEqual([pic.width,pic.height],low?[2048,342]:[4096,683]);
      assert.equal(pic.closed,0);assert.equal(land.nightPic.image.closed,0);
      assert.equal(land.nightPic.image.width,1536);
    }
    dispose({scene});
  }
  assert.equal(warnings.length,missing?1:0);
  assert.ok(views.every(im=>im.closed===1),"release images on exit or partial failure");
  assert.ok(views.length<=(missing?1:2)+(low&&!win.RoomLook?1:0),"do not decode full panorama first");
  if(!early&&!missing)assert.equal(views.length,low&&!win.RoomLook?3:2);
}
(async()=>{
  for(const low of [false,true]){
    await check(low,false,false);
    await check(low,true,false);
    await check(low,false,true);
    await check(low,false,true,true);
    await check(low,true,false,true);
  }
  // Room scripts can still be used without the optional material module.
  delete win.RoomLook;
  await check(false,false,false);await check(true,false,false);
  console.log("ok window textures, early exit, partial failure and fallback");
})().catch(e=>{console.error(e);process.exitCode=1;});
