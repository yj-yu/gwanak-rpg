// node tests/nature-queue.cjs
// Drive the module's normal startup. The ground job enqueues nearby
// vegetation from inside its own animation frame.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
async function scene(initial=1){
  const frames=[],timers=[],events={},warn=[],out=[];
  let clock=0,id=initial,tick;
  const doc={hidden:false,body:{dataset:{season:"spring"}}};
  const batch=()=>({ids:[],put(...entry){out.push(entry);return this.ids.push(entry)-1;},
    remove(){this.ids.length=0;},show(){},get n(){return this.ids.length;}});
  const Kit={families:{},load:async()=>({}),batch};
  const camera=new T.PerspectiveCamera();
  const G={scene:new T.Scene(),B:[],renderer:{},camera,D:{bounds:[-500,-500,500,500],r:[],a:[]},
    hAt:()=>0,buildingAt:()=>false};
  const Roads={ready:true,groundHeight:()=>0,blocked:()=>false,isRoad:()=>false};
  const w={THREE:T,Kit,Roads,__g:G,Render:{tier:"low"}};
  Function("window","document","location","Kit","Roads","performance","addEventListener","requestAnimationFrame",
    "setTimeout","setInterval","console",src)(w,doc,{search:"?gfx=low"},Kit,Roads,{now:()=>clock+=3},
      (k,f)=>events[k]=f,f=>{frames.push(f);return id++;},f=>timers.push(f),f=>tick=f,
      {warn:(...a)=>warn.push(a.map(String)),log(){}});
  assert(await w.KitNature.loaded);
  const frame=()=>{const list=frames.splice(0);for(const fn of list)fn(clock);return list.length;};
  const counts=[];
  for(let i=0;i<8;i++)counts.push(frame());
  assert.equal(warn.length,0,JSON.stringify(warn.slice(0,1)));
  assert.deepEqual(counts,Array(8).fill(1),"nested ground work ran twice in one frame");
  const drain=()=>{let peak=0,jobs=0;
    while(frames.length&&jobs<50000){const n=frame();jobs+=n;peak=Math.max(peak,n);}
    assert(!frames.length&&jobs<50000);
    assert(!warn.length,JSON.stringify(warn.slice(0,1)));
    assert.equal(peak,1);assert.equal(w.KitNature.stats().jobs,0);
  };
  drain();
  assert(out.length>0);
  const before=out.length;
  doc.hidden=true;camera.position.x=122;
  w.Render.tier="high";events["gwanak:gfx"]();
  frame();
  // If the tier event has no static groups to repaint, queue a pass
  // while visible and switch away before the next frame.
  doc.hidden=false;tick();doc.hidden=true;frame();
  assert.equal(frames.length,0);assert.equal(timers.length,1);
  doc.hidden=false;timers.shift()();drain();
  assert(out.length>before);
  return out;
}
(async()=>{
  const first=await scene(1),second=await scene(0);
  assert.deepEqual(second,first);
  console.log("PASS one plant job budget per frame, hide and resume,",first.length,"parts");
})().catch(e=>{console.error(e);process.exitCode=1;});
