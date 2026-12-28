// node tests/dressing-atlas.cjs
// A fresh transparent background for each layer, including after a readback error.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const n=LOW?",src.indexOf("async function materials()"));
const b=src.indexOf("t.format=",a);
assert(a>0&&b>a);
async function trial(n,broken=false){
  const marks=new Map(),canvas={getContext:()=>g},gi={},events=[];
  let height=0;
  const g={
    clearRect(x,y,w,h){assert.deepEqual([x,y,w,h],[0,0,n,n]);marks.clear();},
    drawImage(img,sx,sy,w,h,x,y,W,H){
      assert.equal(img,gi);
      assert.deepEqual([w,h,x,W,H],[256,256,0,n,n]);
      assert.equal(canvas.width,n);assert(y>=0&&y+n<=canvas.height);
      height=Math.max(height,canvas.height);
      const id=sy/256*4+sx/256;
      // Every third layer is transparent, so stale pixels can leak through.
      if(id%3!==2)marks.set(y,id+1);
    },
    getImageData(x,y,w,h){
      assert.deepEqual([x,w,h],[0,n,n]);
      if(broken&&events.length===6)throw new Error("readback failed");
      const v=marks.get(y)||0;events.push(v);
      return {data:new Uint8ClampedArray(n*n*4).fill(v)};
    }
  };
  const run=Function("document","LOW","gi","T","setTimeout","return (async()=>{"+src.slice(a,b)+"return t})()");
  const T={DataArrayTexture:class{constructor(data,...dims){this.data=data;this.dims=dims;}}};
  const p=run({createElement:()=>canvas},n===128,gi,T,ok=>{events.push(-1);ok();});
  if(broken)await assert.rejects(p,/readback failed/);
  else{
    const t=await p;
    assert.deepEqual(t.dims,[n,n,16]);assert.equal(t.data.length,n*n*64);
    const expected=[];
    for(let i=0;i<16;i++){
      const v=i%3===2?0:i+1;
      expected.push(v);if(i%4===3)expected.push(-1);
      assert(t.data.subarray(i*n*n*4,(i+1)*n*n*4).every(x=>x===v));
    }
    assert.deepEqual(events,expected);assert.equal(height,n,"only one layer needs a canvas");
  }
  assert.equal(canvas.width,0);assert.equal(canvas.height,0);
}
(async()=>{for(const n of [128,256]){await trial(n);await trial(n,true);}
console.log("PASS 16 dressing layers, transparent edges, readback cleanup and four groups");})().catch(e=>{console.error(e);process.exitCode=1;});
