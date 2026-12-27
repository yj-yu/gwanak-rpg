// node tests/compression-worker.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const start=src.indexOf("let folding="),end=src.indexOf("\nfunction fold(",start);
assert(start>=0&&end>start);
function load(fail){
  return new Function("fail",`
    const urls=new Set(),workers=new Set(),ST={},QS=new URLSearchParams(),stuck=[];
    let beat=200,seq=0;
    const URL={createObjectURL(){const k="worker-"+(++seq);urls.add(k);return k;},
      revokeObjectURL(k){if(!urls.delete(k))throw Error("invalid release");}};
    class Worker{
      constructor(k){if(fail)throw Error("blocked");workers.add(this);}
      terminate(){workers.delete(this);}
    }
    const still=()=>true;
    ${src.slice(start,end)}
    return {urls,workers,hand,tidy,jobs,
      retire(){stuck.push({o:{deref:()=>null}});ease();},active:v=>folding=v};
  `)(fail);
}
const healthy=load(false);
for(let i=0;i<120;i++){
  const worker=healthy.hand();assert(worker);assert.equal(healthy.hand(),worker);
  healthy.active(1);healthy.tidy();assert.equal(healthy.workers.size,1);
  healthy.active(0);healthy.tidy();assert.equal(healthy.workers.size,0);
}
console.log("unreleased scripts after 120 batches",healthy.urls.size);
assert.equal(healthy.urls.size,0);
healthy.retire();
assert.equal(healthy.workers.size,0);assert.equal(healthy.urls.size,0);
const broken=load(false);let canceled=0;
broken.jobs.set(1,r=>{if(r.err)canceled++;});
broken.hand().onerror({message:"failed"});
assert.equal(broken.workers.size,0);assert.equal(broken.urls.size,0);
assert.equal(canceled,1);assert.equal(broken.hand(),false);
const blocked=load(true);assert.equal(blocked.hand(),false);assert.equal(blocked.urls.size,0);
console.log("PASS worker cleanup, empty queues and failures");
