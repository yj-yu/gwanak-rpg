// node tests/kit-unzip.cjs
// Use the actual gzip file and both decoder paths. No DOM or renderer required.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib");
const src=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const start=src.indexOf("async function unzip("),end=src.indexOf("function parse(",start);
assert(start>0&&end>start);
const gz=fs.readFileSync(require.resolve("../kit/yard.kit.gz")),bytes=Uint8Array.from(gz).buffer;
const raw=z.gunzipSync(gz);
// A position record contains mixed signed and unsigned fields. Keep the
// four streams separate for GPU upload and subsequent memory reclamation.
{
  const a=src.indexOf("function parse(buf)"),b=src.indexOf("const qmul=",a);
  assert(a>0&&b>a);
  const make=new Function("Int8Array","Uint8Array","Int16Array","Uint16Array","Uint32Array",
    src.slice(a,b)+"return parse");
  const parse=make(Int8Array,Uint8Array,Int16Array,Uint16Array,Uint32Array);
  const records=Uint8Array.from({length:60},(_,i)=>(i*41+138)&255);
  for(const wide of [false,true])for(const n of [36,38]){
    const head=Buffer.alloc(n,32);head.write(JSON.stringify({nv:3,wide}));
    const ids=wide?new Uint32Array([2,1,0,65538]):new Uint16Array([2,1,0,65534]);
    const file=Buffer.concat([Buffer.from("KIT1"),Buffer.from([n,0,0,0]),head,records,Buffer.from(ids.buffer)]);
    const input=Uint8Array.from(file).buffer,res=parse(input);
    assert.deepEqual(res.idx,ids);assert.equal(res.idx.buffer.byteLength,ids.byteLength);
    const channels=[[res.P,Int16Array,0,8],[res.N,Int8Array,8,4],[res.C,Uint8Array,12,4],[res.X,Uint16Array,16,4]];
    assert.equal(new Set([input,res.idx.buffer,...channels.map(([a])=>a.buffer)]).size,6);
    for(const [attr,type,off,width] of channels){
      assert(attr instanceof type);
      assert.equal(attr.buffer.byteLength,3*width);
      for(let i=0;i<3;i++)assert.deepEqual(new Uint8Array(attr.buffer,i*width,width),
        records.subarray(i*20+off,i*20+off+width));
    }
    assert.throws(()=>parse(input.slice(0,8+n+59)),RangeError);
  }
  // Count JS writes independently of timing noise. Header decoding still
  // needs the original Uint8Array, so track only destination allocations.
  let writes=0;
  const tracked=ArrayType=>function(...args){
    const view=new ArrayType(...args);
    if(args.length>1)return view;
    return new Proxy(view,{
      get:(v,k)=>Reflect.get(v,k,v),
      set:(v,k,x)=>{writes++;return Reflect.set(v,k,x,v);}
    });
  };
  const measured=make(...[Int8Array,Uint8Array,Int16Array,Uint16Array,Uint32Array].map(tracked));
  const yard=measured(Uint8Array.from(raw).buffer);
  assert(writes<=yard.J.nv*5,"copy no more than five words per vertex, got "+writes);
}
let copies=0;
class CountBlob extends Blob{
  constructor(parts){super(parts);copies+=this.size;}
}
const decode=(pako,ds)=>new Function("window","Blob","pako",src.slice(start,end)+"return unzip")(
  {pako,DecompressionStream:ds},CountBlob,pako);
(async()=>{
  const unpack=decode(null,DecompressionStream);
  const result=await unpack(bytes);
  assert(Buffer.from(result).equals(raw));
  assert.equal(await unpack(result),result,"uncompressed response");
  await assert.rejects(unpack(bytes.slice(0,bytes.byteLength-8)));
  let full;
  const vendor=require("../vendor/pako-inflate.min.js");
  const older=decode({ungzip(input){full=vendor.ungzip(input);return full;}});
  const output=await older(bytes);
  assert(Buffer.from(output).equals(raw));
  assert.equal(full.byteOffset,0);assert.equal(full.byteLength,full.buffer.byteLength);
  const slab=new Uint8Array(raw.byteLength+20);slab.set(raw,10);
  for(const offset of [0,10]){
    slab.set(raw,offset);
    const narrow=await decode({inflate:()=>slab.subarray(offset,offset+raw.byteLength)})(bytes);
    assert(Buffer.from(narrow).equals(raw),"keep only the bytes of a partial view");
  }
  assert.equal(copies,0,"avoid copying packed bytes into a Blob");
  assert(output===full.buffer,"reuse the exact decoder buffer");
  assert(Buffer.from(bytes).equals(gz),"decoding leaves the input intact");
  console.log("PASS kit gzip, exact and partial output buffers and decoder errors");
})().catch(e=>{console.error(e);process.exitCode=1;});
