// node tests/room-retire.cjs
// A transfer can still be reading furniture when the campus is reopened.
// Exercise the actual idle timer, without waiting on a clock or the network.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../rooms.js"),"utf8");
function part(x,y){const a=src.indexOf(x),b=src.indexOf(y,a);assert(a>=0&&b>a);return src.slice(a,b);}
function scene(){
  const timers=new Map(),jobs=[],API={},log=[];
  const win={THREE:{},RoomLook:{
    prepare:async d=>new Promise((done,fail)=>{jobs.push({done:()=>done({}),fail});}),
    reflect:async()=>{},release:r=>log.push("release "+r.def.id)
  }};
  const run=Function("window","API","log","setTimeout","clearTimeout",[
    "const overlay=()=>{},LOW=()=>true,DEFS={},listen=()=>{};",
    "let openFlag=false,camera={},cv={cloneNode:()=>({}),replaceWith(){}};",
    "let renderer={dispose(){log.push('dispose')},forceContextLoss(){log.push('loss')}};",
    part("let retireT=","function ensureRenderer()"),
    'function ensureRenderer(){clearTimeout(retireT);}',
    "function* assemble(def){return {def,scene:{traverse(){}}};}",
    part("function dispose(r)","function prepareActor("),
    part("const breathe=","function visit(def,building)"),
    "return {retire,open(){openFlag=true;ensureRenderer();},DEFS};"
  ].join("\n"))(win,API,log,(f,ms)=>{timers.set(f,ms);return f;},f=>timers.delete(f));
  function fire(){
    const task=timers.keys().next().value;
    if(!task)return false;
    timers.delete(task);task();return true;
  }
  return {run,API,log,jobs,fire,win,timers};
}
(async()=>{
  {
    const {run,API,log,jobs,fire}=scene();
    const first=API.prepare({id:"a"}),second=API.prepare({id:"b"});
    run.retire();fire();
    assert.deepEqual(log,[],"close must not invalidate an in-flight renderer");
    jobs[0].done();API.discard(await first);
    fire();assert.deepEqual(log,["release a"]);
    jobs[1].done();API.discard(await second);
    assert(fire());assert.deepEqual(log,["release a","release b","dispose","loss"]);
    assert.equal(fire(),false);
  }
  {
    const {API,run,log,jobs,fire}=scene();
    const def=run.DEFS.entry={id:"entry"};
    // The door was closed before preparation finished. A registered
    // entrance still has its existing grace period for quick reentry.
    const x=API.prepare(def);jobs[0].done();await x;
    assert(fire());assert.deepEqual(log,[]);
    assert(fire());assert.deepEqual(log,["release entry","dispose","loss"]);
    assert.equal(def._pre,null);
  }
  {
    const {API,jobs,fire,log}=scene();
    const x=API.prepare({id:"side"});jobs[0].done();
    const side=await x;
    assert(fire());assert.ok(side._pre);
    assert(fire());assert.equal(side._pre,null);
    assert.deepEqual(log,["release side","dispose","loss"]);
  }
  {
    const {API,log,jobs,fire}=scene();
    const x=API.prepare({id:"failed"});jobs[0].fail(Error("missing pack"));
    await assert.rejects(x,/missing pack/);
    assert(fire());assert.deepEqual(log,["dispose","loss"]);
  }
  {
    const {API,run,log,jobs,fire}=scene();
    const x=API.prepare({id:"open"});jobs[0].done();await x;
    run.open();
    assert.equal(fire(),false);assert.deepEqual(log,[]);
  }
  {
    const {API,win,log,jobs,fire}=scene();
    win.RoomPreview={};
    const x=API.prepare({id:"preview"});jobs[0].done();await x;
    assert.equal(fire(),false);assert.deepEqual(log,[]);
  }
  console.log("ok renderer retirement while rooms load, cancel, fail or reopen");
})().catch(e=>{console.error(e);process.exitCode=1;});
