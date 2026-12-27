// node tests/geometry-pressure.cjs
// Measure actual transferable ArrayBuffers with a busy, serialized worker.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);}
function run(tight=true,fast=false){
  return new Function("pako","TIGHT","fast",`
    const win=pako,window={pako,CompressionStream},QS=new URLSearchParams(),ST={};
    const LEAN=true,pend=new WeakMap(),slim=new WeakMap(),seenA=new WeakMap(),uploaded=()=>null;
    const slimA=(o,read,drop,packed)=>slim.set(o,{read,packed});
    const measurements={peak:0,single:0,sends:0,bytes:0},sends=[];
    let interrupt=null,inFlight=0;
    class Worker{
      constructor(){
        this.accept=new Function("postMessage","let onmessage;("+squash+")();return onmessage;")(reply=>{
          const bytes=sends.shift();inFlight-=bytes;
          interrupt?.(measurements.sends);
          this.onmessage({data:reply});
        });
      }
      terminate(){}
      postMessage(data,transfer){
        const m=measurements;m.sends++;
        if(m.sends===m.failAt)throw Error("send interrupted");
        const clone=structuredClone(data,{transfer});
        const bytes=clone.b.byteLength;sends.push(bytes);inFlight+=bytes;m.bytes+=bytes;
        m.peak=Math.max(m.peak,inFlight);m.single=Math.max(m.single,bytes);
        this.accept({data:clone});
      }
    }
    ${part("let folding=","function lookA(")}
    return {ST,pend,measurements,slim,
      next(os,fn){interrupt=fn;foldQ.push(...os.map(o=>new WeakRef(o)));foldNext();},
      left:()=>folding+jobs.size+foldQ.length
    };
  `)(require("../vendor/pako-inflate.min.js"),tight,fast);
}
const input=(items,K=Float32Array)=>{
  const a=new K(items+7);
  for(let i=0;i<a.length;i++)a[i]=(i&31)+.25;
  return {array:a.subarray(3,3+items),version:1};
};
async function drain(d){
  const end=Date.now()+8000;
  while(d.left()&&Date.now()<end)await new Promise(done=>setImmediate(done));
  assert.equal(d.left(),0);
}
(async()=>{
  for(const [tight,fast] of [[true,false],[true,true],[false,false]]){
    const d=run(tight,fast);
    const attrs=[input(115201),input(115202),input(1579013),input(131073,Float64Array),
      input(271225,Uint16Array),input(524289,Uint8ClampedArray)];
    const before=attrs.map(a=>new a.array.constructor(a.array));
    d.next(attrs);await drain(d);
    console.log({tight,fast,...d.measurements});
    assert.equal(d.measurements.bytes,before.reduce((a,b)=>a+b.byteLength,0));
    for(const [i,o] of attrs.entries()){
      assert.deepEqual(o.array,before[i],"original stays usable throughout the transfer");
      assert.deepEqual(d.slim.get(o).read(),before[i],"exact round trip");
    }
    if(tight){
      assert(d.measurements.single<=524288);
      assert(d.measurements.peak<=(fast?2097152:1048576));
    }
  }
  for(const event of ["replacement","change","failure"]){
    const d=run(),o=input(580101);
    if(event==="failure")d.measurements.failAt=2;
    d.next([o],send=>{
      if(send!==1)return;
      if(event==="replacement")o.array=o.array.slice();
      if(event==="change"){o.array[0]=99;o.version++;}
    });
    await drain(d);
    assert(!d.slim.has(o),event);assert(!d.pend.has(o));
    if(event==="failure")assert.match(d.ST.foldErr,/interrupted/);
    if(event==="change")assert.equal(o.array[0],99);
    d.next([o]);await drain(d);
    assert.deepEqual(d.slim.get(o).read(),o.array);
  }
  console.log("PASS mobile transfer bounds, live subarrays, interrupted writes and retry");
})().catch(e=>{console.error(e);process.exitCode=1;});
