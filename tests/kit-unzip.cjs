// node tests/kit-unzip.cjs
// Use the actual gzip file and both decoder paths. No DOM or renderer required.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib");
const src=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const start=src.indexOf("async function unzip("),end=src.indexOf("function parse(",start);
assert(start>0&&end>start);
const gz=fs.readFileSync(require.resolve("../kit/yard.kit.gz")),bytes=Uint8Array.from(gz).buffer;
const raw=z.gunzipSync(gz);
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
