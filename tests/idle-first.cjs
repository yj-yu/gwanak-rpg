// node tests/idle-first.cjs
// Reproduce slow or coalesced timers without sleeping or starting the renderer.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(require.resolve("../idle-mods.js"),"utf8");
function play({pending=12,lean=false,mobile=true,early=false}={}){
  const calls=[],timers=[],queue={pending,nearPending(){return this.pending;}};
  let now=0;
  const doc={currentScript:{src:"idle-mods.js?v=abcd1234",getAttribute:()=>"first.js second.js third.js"},
    createElement:tag=>({tag,remove(){}}),head:{appendChild(s){if(s.tag==="script")calls.push(s);}}};
  const ctx={BuildQueue:queue,innerWidth:mobile?360:1440,innerHeight:mobile?740:900,
    document:doc,navigator:{userAgent:""},performance:{now:()=>now},__lean:lean,__g:{},
    setTimeout(fn,ms){timers.push({fn,at:now+ms,ms});},console};
  ctx.window=ctx;
  vm.runInNewContext(source,ctx);
  function step(t=0){
    const job=timers.shift();
    assert(job);
    now=Math.max(job.at,t);job.fn();return now;
  }
  if(early)ctx.IdleMods.boot("second.js");
  else{step();step();} // automatic start and requestIdleCallback fallback
  return {step,queue,calls,timers,api:ctx.IdleMods,start:now};
}
{
  const s=play();
  assert.equal(s.calls.length,0);
  s.step(s.start+29540);
  const t=s.step();
  assert.equal(s.calls.length,1,"timer delays must not extend the first wait by another 49 polls");
  assert.equal(t-s.start,30000);
  assert.equal(s.calls[0].src,"first.js?v=abcd1234");
  s.calls[0].onload();assert.equal(s.timers[0].ms,140);
  s.step();assert.equal(s.calls.length,2);
}
{
  const s=play({lean:true});
  s.step(s.start+95000);
  assert.equal(s.calls.length,1);
  s.calls[0].onload();
  for(let i=0;i<3;i++){
    assert.equal(s.timers[0].ms,1600);s.step();assert.equal(s.calls.length,1);
  }
  s.queue.pending=0;s.step();assert.equal(s.calls.length,2);
  let done=0;s.api.ready(()=>done++);
  s.calls[1].onload();s.step();s.calls[2].onload();
  assert.equal(done,1);assert.equal(s.api.done.length,3);
}
{
  const s=play();
  for(let i=0;i<49;i++)s.step();
  assert.equal(s.calls.length,0);assert.equal(s.step()-s.start,30000);assert.equal(s.calls.length,1);
  const q=play();q.queue.pending=6;
  assert.equal(q.step()-q.start,600);assert.equal(q.calls.length,1);
  assert.equal(play({mobile:false}).calls.length,1);
  const e=play({early:true});
  assert.equal(e.calls.length,1);assert(!e.api.booted());
  e.calls[0].onload();assert.equal(e.timers.at(-1).ms,0);
  e.timers.pop().fn();e.calls[1].onload();assert(e.api.booted());
}
console.log("PASS first idle load, delayed timers, early boot, queue drain and lean pacing");
