// node tests/nature-paint.cjs
// Use the actual model table and batch implementation without a graphics driver.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict");
const T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const bytes=z.gunzipSync(fs.readFileSync(require.resolve("../kit/green.kit.gz")));
async function family(){
  const gl={isContextLost:()=>false,getExtension:()=>null};
  const renderer={capabilities:{isWebGL2:true},domElement:new EventTarget(),getContext:()=>gl};
  // Atlas images use the DOM. This test exercises the model tables only.
  const three={...T,TextureLoader:class {load(){return new T.Texture();}}};
  const w={THREE:three,__g:{renderer,camera:new T.PerspectiveCamera(),scene:new T.Scene()}};
  const noop=()=>{};
  new Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",code)(
    w,{href:"https://local.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,
    async()=>({ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}));
  const f=await w.Kit.load("green");assert(f);
  return {w,f};
}

const source=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
const end=source.indexOf("(function wait(n)");assert(end>0);
async function garden(reference){
  const {w,f}=await family();
  const Kit=w.Kit;
  if(reference)f.tintIfSame=undefined;
  Function("window","Kit","location","addEventListener","requestAnimationFrame",source.slice(0,end)+`
    API.live=true;R={groundHeight:()=>1};season=0;
    API.turn=s=>{season=s;repaintAll();while(left()){const q=fast.length?fast:slow;for(const _ of q.shift()){}}};
  })();`)(w,Kit,{search:""},()=>{},()=>1);
  const api=w.KitNature,g=api.group("dressing");
  for(let i=0;i<128;i++){
    g.bush(["boxwood","wild","burning","azalea"][i%4],i%30,1,i%17,{yaw:.4,t:(i%7)/7});
    g.hedge(i%2?"euonymus":"privet",i%80,2,4,.5,1.2,1,.4,{pitch:.12});
  }
  let writes=0,sent=0;
  const write=f.write,mark=f.dirty.push;
  f.write=function(...a){writes++;return write.apply(this,a);};
  f.dirty.push=function(i){sent++;mark.call(this,i);};
  return {f,g,api,writes:()=>writes,sent:()=>sent};
}
async function main(){
  const a=await garden(true),b=await garden(false);
  const same=()=>{
    for(const k of ["rows","on","part","lim","ball","home"])assert.deepEqual(b.f[k],a.f[k],k);
    assert.equal(a.f.n,b.f.n);assert.equal(a.f.cells.size,b.f.cells.size);
    for(const [k,c] of a.f.cells){
      const q=b.f.cells.get(k);
      assert.deepEqual([...q.ids].sort((a,b)=>a-b),[...c.ids].sort((a,b)=>a-b));
      for(const field of ["lo","hi","end"])assert.deepEqual(q[field],c[field]);
    }
  };
  same();assert.equal(b.g.items[0].k,0);
  for(const s of [1,2,3,0]){
    for(const r of [a,b]){r.g.show(s!==2);r.api.turn(s);}
    same();
  }
  const n=b.f.n;
  assert.equal(a.writes(),4*n);
  console.log("season changes",n,a.writes(),b.writes(),b.sent());
  assert(b.writes()>0&&b.writes()<a.writes()/2,"colors alone should not rebuild transforms");
  assert(b.sent()>0);
  const before=b.sent();b.api.turn(0);
  assert.equal(b.sent(),before,"repeating the same repaint queued new uploads");
  const f=b.f,slot=b.g.g.ids[0],part=f.parts[f.part[slot]].id;
  f.flush({properties:{get:()=>({})}});
  assert.equal(f.dirty.length,0);
  const stamp=f.stamp;
  assert(!f.tintIfSame(slot,"missing",0));
  assert(!f.tintIfSame(undefined,part,0));
  assert(f.tintIfSame(slot,part,0));
  assert.equal(f.rows[slot*12+11],0);
  assert.equal(f.stamp,stamp,"the visible list was invalidated");
  assert.equal(f.dirty.length,1);
  assert.equal(f.dirty.lo,slot);assert.equal(f.dirty.hi,slot);
  for(const r of [a,b]){r.g.remove();assert.equal(r.f.cells.size,0);}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
