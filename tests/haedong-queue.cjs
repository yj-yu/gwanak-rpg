// node tests/haedong-queue.cjs
// Exercise the real shared time budget with a two-slice stand-in for the model.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=file=>fs.readFileSync(require.resolve("../"+file),"utf8");
const perf=read("perf.js"),src=read("b303.js");
const i=perf.indexOf("const slices=new Set();"),j=perf.indexOf("\n\n",perf.indexOf("  stats(){return {done:",i));
const end=src.indexOf("function* build(){");
assert(i>0&&j>i&&end>0);
function run(near,mobile=true,off=false){
  const pos={x:near?76:-219,z:near?1262:-438};
  const w={THREE:T,__isMobile:mobile,__g:{camera:{position:pos}}};
  let t=0,next,log=[];
  const clock={now:()=>t};
  const q=Function("window","OFF","now","requestAnimationFrame",`
    const document={addEventListener(){},hidden:false},Q=[],MOBILE=window.__isMobile,BUDGET=2;
    const booting=()=>false,recordBuild=()=>{},traceBuilds=false;
    ${perf.slice(i,j)}
    return BQ;`)(w,off,clock.now,fn=>{next=fn;return 1;});
  Function("window","BuildQueue","location","navigator","performance",src.slice(0,end)+
    "G=window.__g;API.schedule=scheduleSteps;})();")(w,q,{search:""},{userAgent:""},clock);
  function step(id){log.push(id);t+=3;return true;}
  function* model(){step("start");yield;step("finish");}
  q.slices("other",()=>step("other"));
  w.B303.schedule("B303.model",model());
  if(off){
    assert.deepEqual(log,["other","start","finish"]);
    assert.equal(q.pending,0);return;
  }
  w.B303.schedule("B303.clearSite",(function*(){step("cleanup");})());
  assert.equal(q.nearPending(300),0,"do not extend entry or idle script gates");
  q.slices("walkway",()=>step("walkway"),()=>5);
  for(let frame=0;frame<23&&q.pending;frame++){
    const n=log.length;t+=16;next();
    assert(log.length<=n+1,"respect shared budget");
    if(log.at(-1)==="start")Object.assign(pos,{x:-219,z:-438});
  }
  assert.equal(q.pending,0);
  assert.deepEqual(log,near&&mobile?["walkway","start","other","finish","cleanup"]:
    ["walkway","other","start","finish","cleanup"]);
}
run(true);run(false);run(true,false);run(true,true,true);
console.log("OK 303 priorities, budget, departure and background fallback");
