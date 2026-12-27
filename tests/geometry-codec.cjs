// node tests/geometry-codec.cjs
// Run the game's worker function and decoder with the browser byte layout.
// No mock compression. Chunk boundaries deliberately split every element size.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const pako=require("../vendor/pako-inflate.min.js");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);};
const encode=part("function squash()","let workerURL;");
const decode=part("function opener(","/* 못 지운 버퍼");
const ST={};
let peak=0,blobs=0,inflated=0;
class Probe extends Uint8Array{
  constructor(...args){super(...args);if(typeof args[0]==="number")peak=Math.max(peak,args[0]);}
}
class Input extends Blob{
  constructor(parts){super(parts);blobs+=this.size;}
}
function zip(v){
  return new Promise((done,reject)=>{
    const f=new Function("postMessage","Uint8Array","Blob","let onmessage;("+encode+")();return onmessage;")(
      r=>r.err?reject(Error(r.err)):done(new Uint8Array(r.z)),Probe,Input);
    f({data:{id:1,b:v.buffer,B:v.BYTES_PER_ELEMENT}});
  });
}
// Count backing stores seen across chunks, excluding the final returned
// arrays. The first decoded output must survive reusing the scratch space.
const stores=new WeakSet();
let scratch=0,history=0;
class Meter extends pako.Inflate{
  constructor(...args){
    super(...args);
    const state=this.strm.state;
    let window=state.window;
    Object.defineProperty(state,"window",{
      get:()=>window,
      set(v){
        if(v&&!stores.has(v.buffer)){history+=v.buffer.byteLength;stores.add(v.buffer);}
        window=v;
      }
    });
  }
  set onData(fn){
    Object.defineProperty(this,"onData",{value:v=>{
      if(!stores.has(v.buffer)){stores.add(v.buffer);scratch+=v.buffer.byteLength;}
      fn(v);
    }});
  }
}
const checked={Inflate:Meter,inflate(z){
  const out=pako.inflate(z);inflated=Math.max(inflated,out.length);return out;
}};
const open=new Function("pako","ST",decode+"return opener;")(checked,ST);
(async()=>{
  for(const K of [Uint8Array,Int8Array,Uint8ClampedArray,Uint16Array,Int16Array,Float32Array,Uint32Array,Float64Array]){
    for(const n of [4096,65536,131087]){
      const v=new K(n),b=new Uint8Array(v.buffer);
      for(let i=0;i<b.length;i++)b[i]=(i*131+(i>>2))&255;
      const z=await zip(v);
      // Check the on-disk format with an independent, simple lane decoder.
      const raw=pako.inflate(z);
      for(let j=0;j<K.BYTES_PER_ELEMENT;j++){
        let prev=0;
        for(let i=0;i<n;i++){prev=(prev+raw[j*n+i])&255;if(prev!==b[i*K.BYTES_PER_ELEMENT+j])throw Error("lane "+j);}
      }
      const read=open(z,n,K,K.BYTES_PER_ELEMENT);
      const first=new Uint8Array(read().buffer);
      assert.deepEqual(new Uint8Array(read().buffer),b);
      assert.deepEqual(first,b);
      assert.throws(()=>open(z,n+1,K,K.BYTES_PER_ELEMENT)());
      assert.throws(()=>open(z,n-1,K,K.BYTES_PER_ELEMENT)());
      assert.throws(()=>open(z,0,K,K.BYTES_PER_ELEMENT)());
    }
  }
  console.log({peak,blobs,inflated,unfold:ST.unfold,scratch,history});
  assert.equal(history,32768);
  assert.equal(scratch,65536);
  assert(peak<=65536);assert.equal(blobs,0);assert.equal(inflated,0);
  assert.equal(ST.unfold,48);
  // A bad trailer after two full blocks must not poison the next stream.
  const a=new Uint8Array(131091).fill(255),b=new Uint8Array(196615);
  for(let i=0;i<b.length;i++)b[i]=((i*37)^(i>>5))&255;
  const broken=await zip(a),clean=await zip(b);
  broken[broken.length-1]^=1;
  assert.throws(()=>open(broken,a.length,Uint8Array,1)());
  assert.deepEqual(open(clean,b.length,Uint8Array,1)(),b);
  assert.equal(history,32768);
  console.log("PASS exact vertex bytes across worker and decoder boundaries");
})().catch(e=>{console.error(e);process.exitCode=1;});
