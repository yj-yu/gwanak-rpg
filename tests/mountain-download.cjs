// node tests/mountain-download.cjs
// Exercise the actual compressed maps through fragmented network and cached responses.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),zlib=require("node:zlib");
const src=fs.readFileSync(require.resolve("../mountain-terrain.js"),"utf8");
const i=src.indexOf("  async function inflateTerrain("),j=src.indexOf("  function load()",i);
assert(i>0&&j>i);
let fullReads=0,blobs=0,bytes=0,reads=0;
class Tracked extends Response{
  arrayBuffer(){fullReads++;return super.arrayBuffer();}
  blob(){blobs++;return super.blob();}
}
class Copy extends Blob{
  constructor(parts){super(parts);bytes+=this.size;}
}
function load(native=true,streams=true){
  const window={DecompressionStream:native?DecompressionStream:undefined};
  const document={createElement:()=>({}),head:{appendChild(s){
    window.pako={inflate:a=>Uint8Array.from(zlib.gunzipSync(a))};s.onload();
  }}};
  return Function("window","document","Blob","TransformStream","DecompressionStream",
    src.slice(i,j)+"return inflateTerrain;")(window,document,Copy,streams?TransformStream:undefined,window.DecompressionStream);
}
function reply(raw,broken=false){
  let at=0,first=0;
  return new Tracked(new ReadableStream({pull(c){
    if(at===raw.length){if(broken)c.error(Error("lost connection"));else c.close();return;}
    // Split the gzip marker between chunks with empty chunks on either side.
    let n=[0,1,0,1][first++]??65536;
    const b=raw.subarray(at,at+n);c.enqueue(b);at+=b.byteLength;reads++;
  }}));
}
(async()=>{
  const inflate=load();
  for(const key of ["-v3",""]){
    const gz=fs.readFileSync(require.resolve("../terrain/gwanak-mountain"+key+".bin.gz"));
    const ref=zlib.gunzipSync(gz);
    for(const raw of [gz,ref]){
      const r=reply(raw);assert(Buffer.from(await inflate(r)).equals(ref));
      assert(r.bodyUsed);
    }
    console.log(key||"previous",{compressed:gz.length,raw:ref.length,fullReads,blobs,bytes,reads});
  }
  assert.equal(fullReads+blobs+bytes,0,"avoid buffering the entire response or making an intermediate Blob");
  const raw=Buffer.from("already decoded"),gz=zlib.gzipSync(raw);
  for(const inflate of [load(false),load(true,false),load()]){
    for(const b of [raw,gz]){
      const cached={ok:true,arrayBuffer:async()=>Uint8Array.from(b).buffer};
      assert(Buffer.from(await inflate(cached)).equals(raw));
    }
  }
  for(const b of [Buffer.alloc(0),Buffer.of(31)])assert(Buffer.from(await inflate(reply(b))).equals(b));
  await assert.rejects(inflate(reply(gz.subarray(0,-4))));
  await assert.rejects(inflate(reply(gz,true)),/lost connection/);
  await assert.rejects(inflate(new Response(null,{status:503})),/503/);
  console.log("PASS streamed and plain maps, old responses, fallback, truncation and transport errors");
})().catch(e=>{console.error(e);process.exitCode=1;});
