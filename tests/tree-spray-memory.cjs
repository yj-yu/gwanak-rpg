// node tests/tree-spray-memory.cjs
// Use a deterministic red channel in place of browser-specific WebP decoding.
// Exercise the shipped sheet dimensions, the mip threshold and all alpha modes.
"use strict";
const fs=require("node:fs"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const source=fs.readFileSync(require.resolve("../tree-grow.js"),"utf8");
async function check(S){
  const width=6*S,height=5*S*2+5*S/2;
  let bytes=0,closed=false;
  class Floats extends Float32Array{
    constructor(...args){super(...args);bytes+=this.byteLength;}
  }
  class Canvas{
    drawImage(im,x,y){this.y=y;}
    getContext(){return this;}
    getImageData(x,y,w,h){
      const data=new Uint8ClampedArray(w*h*4);
      for(let i=0,j=this.y*w;i<w*h;i++,j++)data[i*4]=((j^j>>>5)+j%479*19+(j/w|0)*53)&255;
      return {data};
    }
  }
  const self={OffscreenCanvas:Canvas};
  new Function("self","Float32Array","OffscreenCanvas","fetch","createImageBitmap",source)(
    self,Floats,Canvas,async()=>({ok:true,blob:async()=>null}),async()=>({width,height,close(){closed=true;}})
  );
  const n=30,keep=Array.from({length:n},(_,k)=>k===13||k>=15&&k<=20||k===29?0:k===4||k===5?1.4:1);
  const out=await self.TreeGrow.jobs.sprays("sprays",n,keep);
  assert(closed);assert.equal(out.size,S);assert.equal(out.n,n);
  let s=S;
  const hash=crypto.createHash("sha256");
  for(const level of out.levels){
    assert.equal(level.length,s*s*4*n);
    hash.update(level);s>>=1;
  }
  assert.equal(s,0);
  const signature=hash.digest("hex");
  console.log("sprays",S,out.levels.length,bytes,signature);
  assert.equal(signature,S===192?"c6155f33de4ffb12460372bd130f87e047ad106e5d64fd4fa5734fb5e4ecc019":
    "ae0ef4b7e85ca254b4fe4f08847070efadc302b063a6dec21cf2c250d394c4d0");
  assert(bytes<=S*S*5,"more than one layer of float scratch");
  bytes=0;
  const msaa=await self.TreeGrow.jobs.sprays("sprays",n,null);
  assert.equal(bytes,0);assert.equal(msaa.levels.length,1);
  assert.equal(Buffer.compare(msaa.levels[0],out.levels[0]),0);
}
(async()=>{await check(192);await check(384);})().catch(e=>{console.error(e);process.exitCode=1;});