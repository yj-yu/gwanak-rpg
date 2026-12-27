// node tests/wall-wear-slices.cjs
// Drive the actual deferred wall atlas on campus footprints. Simulate a slow
// height sampler without sleeping or relying on the CPU speed of this runner.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const T=require("../three.min.js"),D=require("../campus.json");
const src=fs.readFileSync(path.join(__dirname,"..","wall-wear.js"),"utf8");
const B=D.b.map((b,i)=>{
  const xx=b.p.map(p=>p[0]),zz=b.p.map(p=>p[1]);
  return {p:b.p,top:100+(b.h||i%8),bb:[Math.min(...xx),Math.min(...zz),Math.max(...xx),Math.max(...zz)]};
});
function run(cost){
  let tick,samples=0,peak=0,slices=0,atlas;
  const queue=[],now=()=>samples*cost;
  const THREE={...T,DataTexture:class extends T.DataTexture{
    constructor(...args){super(...args);if(this.format===T.RGFormat){assert(!atlas);atlas=this;}}
  }};
  const G={B,D,scene:{},renderer:{},hAt(x,z){samples++;return Math.sin(x*.01)+Math.cos(z*.01)+80;}};
  const window={THREE,__g:G};
  new Function("window","location","navigator","performance","setTimeout","setInterval",src)(
    window,{search:""},{userAgent:"node"},{now},f=>queue.push(f),f=>{tick=f;});
  const slice=f=>{
    const n=samples;f();peak=Math.max(peak,samples-n);
    assert(!window.WallWear.error,window.WallWear.error);
    assert(++slices<2000);
  };
  for(let i=0;i<8;i++)slice(tick);
  while(queue.length){assert(!atlas,"partial texture was published");slice(queue.shift());}
  assert(atlas&&samples>60000);
  // A second pass with the same buildings should not cook another atlas.
  for(let i=0;i<8;i++)slice(tick);
  assert.equal(queue.length,0);
  return {data:atlas.image.data,n:window.WallWear.stats.texels,samples,peak};
}
const normal=run(0),busy=run(.04);
assert(normal.peak<=4080,"a coarse timer still has a hard bound");
assert(busy.peak<=99,"3 ms at .04 ms per sample plus at most one group of 24");
assert.equal(busy.samples,normal.samples);assert.equal(busy.n,normal.n);
assert.equal(Buffer.compare(Buffer.from(normal.data.buffer),Buffer.from(busy.data.buffer)),0);
console.log("PASS wall map",B.length,"footprints,",normal.n,"texels,",normal.samples,"heights, peak",normal.peak,busy.peak);
