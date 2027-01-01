// node --expose-gc tests/wall-idle.cjs
// Use the actual campus size. A retired working buffer must not affect the live texture.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const T=require("../three.min.js"),D=require("../campus.json");
const src=fs.readFileSync(require.resolve("../wall-wear.js"),"utf8");
const turn=()=>new Promise(done=>setImmediate(done));
async function run(lean){
  const B=D.b.map(({p,h},i)=>{
    const X=p.map(v=>v[0]),Z=p.map(v=>v[1]);
    return {top:100+(h||i%8),p,bb:[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)]};
  });
  let tick,atlas,heights=0;
  const queue=[],refs=[];
  class Pixels extends Uint16Array{
    constructor(...a){
      super(...a);
      if(typeof a[0]==="number"&&this.byteLength>1024*1024)refs.push(new WeakRef(this));
    }
  }
  const THREE={...T,DataTexture:class extends T.DataTexture{
    constructor(...a){super(...a);assert(!atlas);atlas=this;}
  }};
  const w={THREE,__lean:lean,__g:{scene:{},renderer:{},B,D,hAt(){heights++;return 77;}}};
  new Function("window","location","navigator","performance","setTimeout","setInterval","Uint16Array",src)(
    w,{search:""},{userAgent:"node"},{now:()=>0},f=>queue.push(f),f=>tick=f,Pixels);
  function raster(){
    const was=atlas?.image.data;
    for(let i=0;i<8;i++)tick();
    for(let i=0;queue.length;i++){
      assert(i<3000);
      assert.equal(atlas?.image.data,was,"partial image published");
      queue.shift()();
    }
    assert(!w.WallWear.error,w.WallWear.error);
    return atlas.image.data;
  }
  const copy=()=>Buffer.from(new Uint8Array(atlas.image.data.buffer));
  raster();
  const expected=copy(),samples=heights;
  // Several quick changes should keep recycling the same two buffers.
  for(let j=0;j<4;j++){
    B[j*11].top+=20;
    raster();assert.equal(refs.length,2);
  }
  assert(!expected.equals(copy()));
  const current=atlas.image.data,version=atlas.version;
  for(let i=0;i<20;i++)assert.equal(raster(),current);
  assert.equal(atlas.version,version);assert.equal(refs.length,2);
  if(global.gc){
    for(let i=0;i<4;i++){await turn();global.gc();}
    const live=refs.filter(r=>r.deref()).length;
    console.log({lean,live,bytes:live*current.byteLength});
    assert.equal(live,lean?1:2,"idle copies");
  }
  // A new roof edit after idle needs a complete image, not just the last changed strip.
  for(let j=0;j<4;j++)B[j*11].top-=20;
  raster();
  assert.equal(refs.length,lean?3:2);
  assert(expected.equals(copy()),"old changes or ground missing");
  assert.equal(heights,samples);
  B[38].top+=10;raster();assert.equal(refs.length,lean?3:2);
  for(let i=0;i<20;i++)raster();
  const b=B.pop();raster();B.push(b);raster();
  B[38].top-=10;raster();
  assert(expected.equals(copy()),"footprint after idle");
}
(async()=>{await run(false);await run(true);})().catch(e=>{console.error(e);process.exitCode=1;});
