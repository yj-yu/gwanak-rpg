// node tests/room-retry.cjs
// The normal page preloads kit.js. The room fallback must also survive a
// lost script or a single lost pack without leaving an invisible obstacle.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib");
const source=name=>fs.readFileSync(require.resolve("../"+name+".js"),"utf8");
const w={THREE:require("../three.min.js")},loc={search:"?gfx=low",href:"https://local.invalid/"};
const scripts=[],removed=[],stages=[],images=[],requests=[],noop=()=>{};
const doc={createElement:()=>({remove(){removed.push(this);}}),head:{appendChild:s=>scripts.push(s)}};
const renderer={getContext:()=>({getExtension:()=>null,isContextLost:()=>false})};
const decode=async()=>{const im={closed:0,close(){this.closed++;}};images.push(im);return im;};
const fetch=async url=>{
  const f=new URL(url).pathname;
  if(f==="/room-light/index.json")return {ok:true,json:async()=>({"commons-a":"test"})};
  requests.push(f);
  if(f==="/kit/in-food-band.kit.gz"&&requests.filter(k=>k===f).length===1)return {ok:false,status:503};
  const buf=z.gunzipSync(fs.readFileSync(__dirname+"/.."+f));
  return {ok:true,arrayBuffer:async()=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)};
};
const quiet={log:noop,warn:noop};
Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch","console",source("kit"))(
  w,loc,doc,performance,noop,noop,noop,fetch,quiet);
const kit=w.Kit,stage=kit.stage;
kit.stage=(...args)=>{const s=stage(...args);stages.push(s);return s;};
delete w.Kit;
Function("window","location","document","Kit","fetch","createImageBitmap",source("rooms-look"))(w,loc,doc,kit,fetch,decode);
const look=w.RoomLook;
const prepare=()=>look.prepare({id:"commons-a",kits:["indoor-small","in-food-band"]},renderer,true);
(async()=>{
  const waiting=Promise.allSettled([prepare(),prepare()]);
  assert.equal(scripts.length,1);
  scripts[0].onerror(Error("503"));
  assert((await waiting).every(r=>r.status==="rejected"));
  assert.equal(stages.length,0);
  const failed=assert.rejects(prepare(),/in-food-band/);
  assert.equal(scripts.length,2,"a new visit must retry the script");
  assert.deepEqual(removed,[scripts[0]]);
  w.Kit=kit;scripts[1].onload();
  await failed;
  assert.equal(stages.length,1);
  assert(stages[0].gone&&!stages[0].fams.size);
  assert.deepEqual(images.map(i=>i.closed),[1],"release light on incomplete room");
  const room=await prepare();
  assert.equal(scripts.length,2);
  assert.equal(requests.filter(f=>f.includes("indoor-small")).length,1);
  assert.equal(requests.filter(f=>f.includes("in-food-band")).length,2);
  assert(room.stage.find("sofa-tuft")&&room.stage.find("guitar-a"));
  assert.deepEqual(images.map(i=>i.closed),[1,0]);
  look.release(room);
  assert.deepEqual(images.map(i=>i.closed),[1,1]);
  assert(stages.every(s=>s.gone));
  w.Kit={off:true};
  const disabled=await prepare();
  assert.equal(disabled.stage,null);
  look.release(disabled);
  assert.equal(scripts.length,2);
  console.log("room script and pack retry OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
