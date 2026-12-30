// node tests/room-geometry-window.cjs
// A room can upload a shorter view of the shared pack. Cover every LOD,
// glass after the solid indices, two open rooms, and late replacements.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict"),THREE=require("../three.min.js");
const data=n=>fs.readFileSync(require.resolve("../"+n+".js"),"utf8"),noop=()=>{};
const location={href:"https://test.invalid/",search:"?gfx=low&roombake=0"},window={THREE};
const fetch=async url=>{
  if(!url.includes(".kit.gz"))return new Promise(()=>{});
  const b=z.gunzipSync(fs.readFileSync(__dirname+"/../kit/"+new URL(url).pathname.split("/").at(-1)));
  return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
};
Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",data("kit"))(
  window,location,{},performance,noop,noop,noop,fetch);
Function("window","location","document","Kit","fetch",data("rooms-look"))(window,location,{},window.Kit,fetch);
const {RoomLook:look}=window,renderer={getContext:()=>({getExtension:()=>null})};
async function prepare(name){
  const def={kits:[name]},pre=await look.prepare(def,renderer,true);
  const r={scene:pre.scene,def},c={def};look.tools(c,r,pre,true);
  const f=pre.stage.family(name),b=pre.stage.batch(name);
  assert(f,name);
  return {b,f,put:id=>b.put(id,0,0,0),mount:()=>look.finish(r,def,true),release:()=>look.release(r)};
}
function verify(f,used,full=false){
  const {D,geo:g}=f,a=g.attributes;
  let v=0,i=0;
  for(const p of used)for(const [start,n,first,count,glass] of p.lods){
    v=Math.max(v,first+count);i=Math.max(i,start+n+(glass||0));
  }
  if(full){v=D.J.nv;i=D.idx.length;}
  assert.equal(g.index.count,i,"draw range including glass");
  assert.equal(a.position,a.aP);assert.equal(a.normal,a.aN);
  for(const [attr,source,size] of [[a.aP,D.P,v],[a.aN,D.N,v],[a.aC,D.C,v],[a.aT,D.X,v],[g.index,D.idx,i]]){
    assert.equal(attr.count,size);assert.equal(attr.array.length,size*attr.itemSize);
    assert.equal(attr.array.buffer,source.buffer);assert.equal(attr.array.byteOffset,source.byteOffset);
  }
  assert.equal(D.P.length,D.J.nv*4);assert.equal(D.idx.length,D.J.ni);
}
(async()=>{
  const a=await prepare("indoor-small"),b=await prepare("indoor-small");
  assert.equal(a.f.D,b.f.D);
  const slot=a.put("laptop");a.b.hide(slot);a.mount();
  verify(a.f,[a.f.parts[0]]);
  verify(b.f,[],true);
  b.put("cup");b.mount();
  let dropped=0;a.f.geo.addEventListener("dispose",()=>dropped++);
  a.b.set(slot,1,0,1,{});a.b.hide(slot,false);
  verify(a.f,[a.f.parts[0]]);assert.equal(dropped,0);
  a.b.set(slot,2,0,1,{},"backpack");verify(a.f,[],true);
  a.put("mug");assert.equal(dropped,1);
  a.release();verify(b.f,[b.f.parts[b.f.idx.get("cup")]]);b.release();
  const glass=await prepare("in-art-gym");
  glass.put("hoop-mobile");glass.mount();
  verify(glass.f,[glass.f.parts[glass.f.idx.get("hoop-mobile")]]);
  assert(glass.f.parts[0].lods.some(l=>l[4]>0));glass.release();
  const last=await prepare("indoor-door");
  last.put("door-steel-in");last.mount();assert(last.f.needPart);
  last.put("door-wood");verify(last.f,[],true);
  assert(!last.f.needPart,"load the deferred door atlas too");last.release();
  console.log("ok room range, hidden prop, glass, transforms, late additions and replacements");
})().catch(e=>{console.error(e);process.exitCode=1;});
