// node tests/tree-grow-cost.cjs
// Count arithmetic in the actual tree builder. The far level displays one card in three.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const bin=require("node:zlib").gunzipSync(fs.readFileSync(require.resolve("../trees/trees.bin.gz")));
const file=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength);
const source=fs.readFileSync(require.resolve("../tree-grow.js"),"utf8");
const seen={sin:0,cos:0,imul:0,hypot:0},math=Object.create(Math),self={};
for(const k in seen)math[k]=(...a)=>{seen[k]++;return Math[k](...a);};
new Function("self","fetch","Math",source)(self,async()=>({ok:true,arrayBuffer:async()=>file}),math);
(async()=>{
  const jobs=self.TreeGrow.jobs,heads=await jobs.open("trees");
  for(const [levels,winter] of [[[2],false],[[1,2],false],[[1,2],true],[[0,1,2],false]]){
    for(const k in seen)seen[k]=0;
    const B=jobs.build(levels,heads.map(h=>winter&&!/pine|fir|juniper/.test(h.sp)));
    console.log(levels,winter,B.P.length/4,B.I.length/3,seen);
    if(levels.length===1){
      assert.equal(B.P.length,72304*4);
      assert.equal(B.I.length,40020*3);
      assert(seen.sin+seen.cos<90000,"far branches still turn discarded cards");
      assert(seen.hypot<105000,"far branches still normalize discarded axes");
      assert(seen.imul<450000,"far branches still randomize discarded cards");
    }
    if(levels.length===2){
      assert(seen.sin+seen.cos<330000,"repeat work on branch rings");
      for(const [near,far] of B.parts){
        const [a,m,x]=near,[b,n,y]=far;
        assert.equal((n-y)/6,Math.ceil((m-x)/18));
        // Both levels use flat cards. Every third one must retain even its
        // original rank, wind anchor, lighting and UVs after skipping splits.
        for(let i=b+y,j=a+x;i<b+n;i+=6,j+=18){
          const v=B.I[i],u=B.I[j];
          for(const attr of [B.P,B.A,B.N,B.U]){
            const width=attr===B.U?2:4;
            for(let k=0;k<4*width;k++)assert.equal(attr[v*width+k],attr[u*width+k]);
          }
        }
      }
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});