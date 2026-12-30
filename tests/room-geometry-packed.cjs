// node tests/room-geometry-packed.cjs
// Use the same pack at two quality levels and compare what the renderer can read.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict"),THREE=require("../three.min.js");
const read=n=>fs.readFileSync(require.resolve("../"+n+".js"),"utf8"),noop=()=>{};
const location={href:"https://test.invalid/",search:"?gfx=low&roombake=0"},window={THREE,__lean:true};
const fetch=async url=>{
  if(!url.includes(".kit.gz"))return new Promise(()=>{});
  const b=z.gunzipSync(fs.readFileSync(__dirname+"/../kit/"+new URL(url).pathname.split("/").at(-1)));
  return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
};
Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",read("kit"))(
  window,location,{},performance,noop,noop,noop,fetch);
Function("window","location","document","Kit","fetch",read("rooms-look"))(window,location,{},window.Kit,fetch);
const {RoomLook:look,Kit}=window;
const renderer={getContext:()=>({getExtension:()=>null}),properties:{get:()=>({})}};
const camera=new THREE.PerspectiveCamera(65,1,.1,300);
async function open(name,items,lean){
  window.__lean=lean;
  const def={kits:[name]},pre=await look.prepare(def,renderer,true),r={scene:pre.scene,def};
  look.tools({def},r,pre,true);
  const f=pre.stage.family(name),b=pre.stage.batch(name);
  for(const id of items)assert(b.put(id,0,0,-4,{far:100})>=0);
  b.hide(1);look.finish(r,def,true);b.hide(1,false);
  return {f,b,release:()=>look.release(r)};
}
const channels=g=>["aP","aC","aT","aN"].map(k=>g.attributes[k]);
const size=f=>[...channels(f.geo),f.geo.index].reduce((n,a)=>n+a.array.byteLength,0);
function image(f,shadow){
  const t=shadow?f.shade:f.main;
  f.list(renderer,camera,t,shadow);
  const result=[],ids=f.geo.index.array;
  for(let k=0;k<t.draws;k++)for(const clear of [false,true]){
    const start=(clear?t.arr.cs:t.arr.s)[k]/f.bytes,count=(clear?t.arr.cc:t.arr.c)[k];
    assert(start+count<=ids.length);
    const hash=require("node:crypto").createHash("sha256");
    for(const a of channels(f.geo)){
      const out=new a.array.constructor(count*a.itemSize);
      for(let i=0;i<count;i++){
        const p=ids[start+i]*a.itemSize;
        assert(p+a.itemSize<=a.array.length);
        out.set(a.array.subarray(p,p+a.itemSize),i*a.itemSize);
      }
      hash.update(out);
    }
    result.push([count,clear,t.arr.n[k],hash.digest("hex")]);
  }
  assert(t.draws>0,[f.name,shadow,camera.position.z].join(' '));return result;
}
(async()=>{
  let glass=0,total=0,small=0;
  for(const [family,items,late] of [
    ["indoor-store",["cabinet-glass","book-truck","locker"],"mag-rack"],
    ["in-food-band",["sofa-tuft","guitar-a","amp-combo"],"drum-kit"],
    ["in-art-gym",["hoop-mobile","table-tennis","speaker-hang"],"ball-basket"]
  ]){
    const a=await open(family,items,false),b=await open(family,items,true);
    assert.equal(a.f.D,b.f.D);assert.equal(a.f.parts,b.f.parts);
    assert.equal(b.f.geo.attributes.aP,b.f.geo.attributes.position);
    assert.equal(b.f.geo.attributes.aN,b.f.geo.attributes.normal);
    const large=size(a.f),compact=size(b.f);total+=large;small+=compact;
    assert(compact*2<large,"GPU savings must pay for the CPU copy");
    assert.deepEqual(Kit.geometry(a.f,items[0],0).index.array,Kit.geometry(b.f,items[0],0).index.array);
    for(const dist of [0,38]){
      camera.position.z=dist;camera.updateMatrixWorld(true);a.f.stage.eye.copy(camera.position);b.f.stage.eye.copy(camera.position);
      for(const shadow of [false,true]){
        const original=image(a.f,shadow);
        glass+=original.filter(r=>r[0]&&r[1]).length;
        assert.deepEqual(image(b.f,shadow),original);
      }
    }
    let drops=0;b.f.geo.addEventListener("dispose",()=>drops++);
    b.b.set(1,0,0,-4,{far:100},items[0]);assert.equal(size(b.f),compact);
    if(family==="in-art-gym")b.b.put(late,0,0,-4);else b.b.set(0,0,0,-4,{},late);
    assert.equal(drops,1);
    assert.equal(b.f.geo.index.array,b.f.D.idx);assert.equal(b.f.geo.attributes.position.array,b.f.D.P);
    assert.equal(size(a.f),large);
    b.release();a.release();
  }
  assert(glass>0);
  console.log("PASS room draws",total,small,glass);
})().catch(e=>{console.error(e);process.exitCode=1;});
