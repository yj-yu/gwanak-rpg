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
    const recs=new Set();let script,disk,resolve,dropped=0,gpu=0,loads=0;
    const readBackup=()=>new Promise(done=>{resolve=done;});
    const document={head:{appendChild(s){script=s;loads++;}},createElement:()=>({})};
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
    const live=o=>!!o;
    ${part("function letGo(","async function savePicture(")}
    return {ST,pend,measurements,slim,retire,seenA,widths,
      picture(t,fn,r={n:1}){interrupt=fn;letGo(r,t,{},{});foldNext();},
      delayed(t){
        window.pako=null;
        const r={n:1,t:new WeakRef(t),done:true};
        recs.add(r);
        this.picture(t,null,r);
        return ()=>{window.pako=pako;script?.onload?.();return r.done;};
      },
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
      d.seenA.set(o,{lanes:position?3:1});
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
    o.itemSize=channels;d.seenA.set(o,{lanes:3});
    d.next([o]);await drain(d);
    const width=K.BYTES_PER_ELEMENT*(n%3||channels!==3?1:3);
    assert.deepEqual([...d.widths],[width]);
    assert(d.measurements.single<=524288);
    assert.equal(d.measurements.single%width,0);
    assert.deepEqual(d.slim.get(o).read(),o.array);
  }
  // UVs, packed positions and roads. The last row of each slice has
  // to finish in the same block, including after an odd byte offset.
  for(const [K,lanes] of [[Float32Array,2],[Uint16Array,2],[Int16Array,4],[Int8Array,4]]){
    const d=run(),o=input(270003*lanes,K),before=o.array.slice();
    o.itemSize=lanes;d.seenA.set(o,{lanes});
    d.next([o]);await drain(d);
    const width=K.BYTES_PER_ELEMENT*lanes;
    assert.deepEqual([...d.widths],[width]);
    assert(d.measurements.sends>1&&d.measurements.single<=524288);
    assert.equal(d.measurements.single%width,0);
    assert.deepEqual(d.slim.get(o).read(),before);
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
  // After capacity is exhausted, a static array texture must still own an
  // exact local backup. Do not wake it just to inspect a duplicate request.
  {
    const d=run(),v=input(65536,Uint8Array).array;
    const image={data:v,width:128,height:128,depth:1};
    const t={source:{data:image},userData:{frozenLayers:true},isDataArrayTexture:true,version:2};
    d.storage("offline");
    const ready=d.delayed(t);
    assert.equal(d.reads().loads,1);
    assert.equal(d.left(),0,"missing decoder must not hold up startup");
    assert.equal(image.data,v);
    assert.equal(ready(),false,"decoder arrival must reopen the missed texture");
    d.picture(t);await drain(d);
    assert.equal(typeof Object.getOwnPropertyDescriptor(image,"data").get,"function");
    assert.deepEqual(image.data,v);
  }
  {
    // A tree atlas is disposed on loss. Only a real upload at the current
    // version may make it eligible again, with no forced texture update.
    const d=run(),v=input(65536,Uint8Array).array;
    const image={data:v,width:128,height:128,depth:1};
    const t={source:{data:image},userData:{frozenLayers:true},isDataArrayTexture:true,version:1};
    const record={n:1,at:0,t:new WeakRef(t),closed:true};
    d.storage("offline");
    const inspect=new Function("properties","letGo",`
      const fast=false,now=()=>5000,R={properties:{get:()=>properties}};
      const on=k=>k==="canvas",alloc={get:()=>({f:0x8C43})},window={TexPack:{}};
      ${part("const QUIET=","const slim=")}
      return look;
    `);
    const props={},scan=inspect(props,r=>d.picture(t,null,r));
    scan(record);
    props.__webglTexture={};props.__version=0;scan(record);
    assert(record.closed&&!record.done&&!d.measurements.sends);
    props.__version=t.version;scan(record);await drain(d);
    assert(!record.closed&&record.done,"the renderer reused this exact atlas");
    assert.equal(typeof Object.getOwnPropertyDescriptor(image,"data").get,"function");
    assert.deepEqual(image.data,v);
  }
  for(const event of ["offline","protected","replace","update","partial","new","skip","frozen","write"]){
    const d=run(),v=input(1536*1024,Uint8Array).array,original=v.slice();
    const image={data:v,width:128,height:128,depth:24};
    const t={source:{data:image},userData:{frozenLayers:event!=="skip"},isDataArrayTexture:true,version:5};
    if(event==="frozen")Object.freeze(image);
    d.storage(event==="protected"?"protected":"offline");
    if(event==="partial")d.measurements.failAt=2;
    const next=new Uint8Array([1,2,3,4]);
    d.picture(t,step=>{
      if(step!==1)return;
      if(event==="replace")image.data=next;
      if(event==="update")t.version++;
      if(event==="new")t.source={data:{data:next}};
    });
    await drain(d);
    const desc=()=>Object.getOwnPropertyDescriptor(image,"data");
    if(["offline","protected","write"].includes(event)){
      assert.equal(typeof desc().get,"function","raw texture still resident without disk");
      assert.deepEqual([...d.widths],[4]);
      assert.equal(d.measurements.bytes,original.length);
      assert(d.measurements.peak<=524288);
      d.picture(t);await drain(d);
      assert.equal(typeof desc().get,"function","duplicate visit unpacked the image");
      assert.equal(d.measurements.bytes,original.length);
      if(event==="write")image.data=next;
      const restored=image.data;
      assert.deepEqual(restored,event==="write"?next:original);
      assert.equal(desc().value,restored);
      assert.equal(restored,image.data);
    }else{
      assert.equal(desc().value,event==="replace"?next:v);
      if(event==="new")assert.equal(t.source.data.data,next);
      if(event==="skip"||event==="frozen")assert.equal(d.measurements.sends,0);
    }
    assert.deepEqual(v,original,"the active texture was detached or modified");
  }
  for(const event of ["disk","live","device","batch","load"]){
    const d=run(),v=input(24099).array,orig=v.slice(),o=d.retire(v,event==="live");
    o.itemSize=3;d.seenA.set(o,{lanes:3});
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
