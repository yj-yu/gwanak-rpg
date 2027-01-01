// node tests/geometry-pressure.cjs
// Measure actual transferable ArrayBuffers with a busy, serialized worker.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);}
function run(tight=true,fast=false){
  return new Function("pako","TIGHT","fast",`
    const window={pako,CompressionStream},QS=new URLSearchParams(),ST={};
    const LEAN=true,pend=new WeakMap(),slim=new WeakMap(),seenA=new WeakMap();
    const staticSources=new WeakMap(),buffers=new WeakMap(),uploaded=v=>buffers.get(v),gl={isBuffer:b=>b.valid};
    const slimA=(o,read,drop,packed)=>slim.set(o,{read,packed});
    const measurements={peak:0,single:0,sends:0,bytes:0},sends=[],widths=new Set();
    let interrupt=null,inFlight=0,beat=1,resident=new WeakSet();
    const stuck=[],still=()=>false,V={db:{transaction:()=>({objectStore:()=>({})})}};
    let disk,resolve,dropped=0,gpu=0,loads=0;
    const readBackup=()=>new Promise(done=>{resolve=done;});
    const document={head:{appendChild(){loads++;}},createElement:()=>({})};
    function retire(v,live){
      const o={version:1};
      const s={n:v.length,K:v.constructor,bytes:v.byteLength,ref:{deref:()=>live?v:null},
        key:{key:"test"},read(){gpu++;return v.slice();},drop(){dropped++;}};
      slim.set(o,s);stuck.push({o:new WeakRef(o),dead:true});return o;
    }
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
        const m=measurements;m.sends++;widths.add(data.B);
        if(m.sends===m.failAt)throw Error("send interrupted");
        const clone=structuredClone(data,{transfer});
        const bytes=clone.b.byteLength;sends.push(bytes);inFlight+=bytes;m.bytes+=bytes;
        m.peak=Math.max(m.peak,inFlight);m.single=Math.max(m.single,bytes);
        this.accept({data:clone});
      }
    }
    ${part("let folding=","function lookA(")}
    return {ST,pend,measurements,slim,retire,seenA,widths,
      upload(o,valid=true){buffers.set(o.array,{valid});},
      storage(mode){if(mode==="offline")V.db=null;if(mode==="protected")V.readOnly=true;},
      ease(ready=true){beat+=21;window.pako=ready?pako:null;ease();},
      deliver(v){disk=v.slice();resolve(disk);},
      reset(){resident=new WeakSet();},
      reads(){return {gpu,dropped,loads,waiting:stuck.length,disk:disk?.byteLength};},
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
  // Compare identical samples as XYZ and as a non-position attribute.
  // Include a nonzero byte offset, signed zero and exact NaN payloads.
  for(const count of [3000,80000]){
    const v=input(count*3).array,words=new Uint32Array(v.buffer,v.byteOffset,v.length);
    for(let i=0;i<count;i++){
      v[3*i]=100+(i%200)*.125;
      v[3*i+1]=Math.floor(i/200)*.25;
      v[3*i+2]=-17.375;
    }
    words[3]=0x80000000;words[31]=0x7fc00013;
    const before=new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice();
    let scalar;
    for(const position of [false,true]){
      const d=run(),o={array:v,itemSize:3,version:0};
      d.seenA.set(o,{position});
      d.next([o]);await drain(d);
      const s=d.slim.get(o);
      assert.deepEqual([...d.widths],[position?12:4]);
      assert(d.measurements.single<=524288);
      assert.equal(d.measurements.single%(position?12:4),0);
      for(let i=0;i<2;i++)assert.deepEqual(new Uint8Array(s.read().buffer),before);
      if(position)assert(s.packed<scalar,"axis order should shrink grid positions");
      else scalar=s.packed;
    }
  }
  for(const [K,n,channels] of [[Uint8Array,600003,3],[Uint16Array,420003,3],
    [Float64Array,93003,3],[Float32Array,9001,3],[Float32Array,9000,4]]){
    const d=run(),o=input(n,K);
    o.itemSize=channels;d.seenA.set(o,{position:true});
    d.next([o]);await drain(d);
    const width=K.BYTES_PER_ELEMENT*(n%3||channels!==3?1:3);
    assert.deepEqual([...d.widths],[width]);
    assert(d.measurements.single<=524288);
    assert.equal(d.measurements.single%width,0);
    assert.deepEqual(d.slim.get(o).read(),o.array);
  }
  // A large first job delays the others. The renderer can upload the
  // second mesh before the worker gets to it. Never drop the fallback.
  for(const mode of ["live","invalid","offline","protected"]){
    const d=run(),a=input(288000),b=input(160000),c=input(4096);
    d.storage(mode);
    d.next([a,b,c]);
    assert(!d.pend.has(b));
    d.upload(b,mode!=="invalid");
    await drain(d);
    const need=mode!=="live";
    assert.equal(d.measurements.bytes,a.array.byteLength+c.array.byteLength+(need?b.array.byteLength:0),mode);
    assert.equal(d.slim.has(b),need);assert(!d.pend.has(b));
    if(need)assert.deepEqual(d.slim.get(b).read(),b.array);
    assert.deepEqual(d.slim.get(c).read(),c.array);
  }
  // If upload wins while the worker is already doing the copy, keep
  // the completion check. A later invalidation must allow a new offer.
  {
    const d=run(),a=input(9901);
    d.next([a]);d.upload(a);
    await drain(d);
    assert(!d.slim.has(a)&&!d.pend.has(a));
    d.upload(a,false);d.next([a]);await drain(d);
    assert.deepEqual(d.slim.get(a).read(),a.array);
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
  for(const event of ["disk","live","device","batch","load"]){
    const d=run(),v=input(24099).array,orig=v.slice(),o=d.retire(v,event==="live");
    o.itemSize=3;d.seenA.set(o,{position:true});
    d.ease(event!=="load");
    if(event==="load"){
      assert.equal(d.reads().loads,1);assert.equal(d.reads().waiting,1);
      d.ease();
    }
    if(event==="device")d.reset();
    if(event==="batch")d.slim.get(o).drop=null;
    if(event!=="live")d.deliver(v);
    await drain(d);
    const stats=d.reads();
    assert.equal(stats.gpu,0,"no blocking read on the render thread");
    assert.deepEqual(v,orig);
    if(event==="device"||event==="batch"){
      assert(!d.slim.get(o).packed);assert.equal(stats.dropped,0);
    }else{
      assert.equal(stats.dropped,1);assert.deepEqual([...d.widths],[12]);
      if(event!=="live")assert.equal(stats.disk,0,"a private disk result can transfer without a slice");
      assert.deepEqual(d.slim.get(o).read(),orig);
    }
  }
  console.log("PASS transfer bounds, subarrays, interruptions, decoder availability and deferred release without GPU reads");
})().catch(e=>{console.error(e);process.exitCode=1;});
