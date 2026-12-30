// node tests/nature-queue.cjs
// Drive the module's normal startup. The ground job enqueues nearby
// vegetation from inside its own animation frame.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
// Interleave two cells at every yield. Their random streams must reset
// at each point and remain independent even when one plant uses more draws.
{
  const kernels=src.slice(src.indexOf("const h32="),src.indexOf("const lin="));
  const body=src.slice(src.indexOf("function* build(L,"),src.indexOf("function stream(L,"));
  const {build,hk,expected}=Function(`
    const window={},ST={chunks:0},inMap=()=>true,hk=(i,j)=>i*65536+j;
    function* feet(){} function* curbs(){}
    class Group{calls=[];put(...a){this.calls.push(["put",...a]);}
      bush(...a){this.calls.push(["bush",...a]);}rock(...a){this.calls.push(["rock",...a]);}}
    ${kernels}
    ${body}
    return {build,hk,expected:(a,b,cell)=>{
      let s=h32(a,b,cell)||1;
      return ()=>{s=Math.imul(s^(s>>>15),s|1);s^=s+Math.imul(s^(s>>>7),s|61);return ((s^(s>>>14))>>>0)/4294967296;};
    }};
  `)();
  const test=(i,j,cell)=>{
    const C={},calls=[],streams=new Set();
    const L={cell,name:cell===16?"small":"big",step:2,C:new Map([[hk(i,j),C]]),fn(c,x,z,r){
      streams.add(r);
      const a=Math.round(x/2),b=Math.round(z/2),ref=expected(a,b,cell);
      assert.equal(x,(a+(ref()-.5)*.92)*2);
      assert.equal(z,(b+(ref()-.5)*.92)*2);
      for(let n=0;n<(a&7);n++)assert.equal(r(),ref());
      const method=["put","rock","bush"][calls.length%3];
      calls.push([method,x,z,ref()]);c[method](x,z,r());
    }};
    const job=build(L,i,j,C);
    return {step:()=>job.next().done,check(){
      assert.equal(calls.length,(cell/2)**2);
      assert.deepEqual(C.g.calls,calls);
      assert.equal(streams.size,1,"one random stream per cell");
      return [...streams][0];
    }};
  };
  const a=test(-1,0,32),b=test(0,-3,16);
  let doneA=false,doneB=false;
  while(!doneA||!doneB){doneA=a.step();doneB=b.step();}
  assert.notEqual(a.check(),b.check());
}
async function scene(initial=1,burst){
  const frames=[],timers=[],events={},warn=[],out=[];
  let clock=0,id=initial,tick;
  const doc={hidden:false,body:{dataset:{season:burst?.tier==="high"?"autumn":"spring"}}};
  const batches=[];
  const batch=()=>{
    const ids=[];batches.push(ids);
    return {ids,put(...entry){out.push(entry);return ids.push(entry)-1;},
      remove(){ids.length=0;},show(){},get n(){return ids.length;}};
  };
  const Kit={families:{},load:async()=>({}),batch};
  const camera=new T.PerspectiveCamera();
  const G={scene:new T.Scene(),B:[],renderer:{},camera,D:{bounds:[-500,-500,500,500],r:[],a:[]},
    hAt:()=>0,buildingAt:()=>false};
  const Roads={ready:true,groundHeight:()=>0,blocked:()=>false,isRoad:()=>false};
  const w={THREE:T,Kit,Roads,__g:G,Render:{tier:burst?.tier||"low"}};
  Function("window","document","location","Kit","Roads","performance","addEventListener","requestAnimationFrame",
    "setTimeout","setInterval","console",src)(w,doc,{search:"?gfx=low"},Kit,Roads,{now:()=>clock+=3},
      (k,f)=>events[k]=f,f=>{frames.push(f);return id++;},f=>timers.push(f),f=>tick=f,
      {warn:(...a)=>warn.push(a.map(String)),log(){}});
  assert(await w.KitNature.loaded);
  const frame=()=>{const list=frames.splice(0);for(const fn of list)fn(clock);return list.length;};
  const drain=()=>{let peak=0,jobs=0;
    while(frames.length&&jobs<50000){const n=frame();jobs+=n;peak=Math.max(peak,n);}
    assert(!frames.length&&jobs<50000);
    assert(!warn.length,JSON.stringify(warn.slice(0,1)));
    assert.equal(peak,1);assert.equal(w.KitNature.stats().jobs,0);
  };
  if(burst){
    for(let i=0;!tick&&frames.length&&i<1000;i++)frame();
    assert.equal(typeof tick,"function");
    for(let i=0;i<burst.delay;i++)frame();
    for(const tier of burst.changes){
      w.Render.tier=tier;events["gwanak:gfx"]();tick();
    }
    doc.body.dataset.season="autumn";tick();
    drain();
    const {chunks,groups,items}=w.KitNature.stats();
    const live=batches.flat().map(entry=>JSON.stringify(entry)).sort();
    assert(live.length>0);
    return {chunks,groups,items,live};
  }
  const counts=[];
  for(let i=0;i<8;i++)counts.push(frame());
  assert.equal(warn.length,0,JSON.stringify(warn.slice(0,1)));
  assert.deepEqual(counts,Array(8).fill(1),"nested ground work ran twice in one frame");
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
  // A queued cell reads the current settings when it actually starts. A
  // cell that already started still needs one replacement at the new tier.
  const direct=await scene(1,{tier:"high",changes:[],delay:0});
  for(const delay of [0,150]){
    const changed=await scene(1,{tier:"low",changes:["high","low","high"],delay});
    assert.equal(changed.groups,direct.groups);assert.equal(changed.items,direct.items);
    assert(changed.live.length===direct.live.length&&changed.live.every((s,i)=>s===direct.live[i]),"stale plants survived a tier change");
    if(!delay)assert.equal(changed.chunks,direct.chunks,"unstarted cells rebuilt more than once");
    else assert(changed.chunks>direct.chunks&&changed.chunks<direct.chunks*2);
  }
  console.log("PASS one plant job budget per frame, hide and resume,",first.length,"parts");
})().catch(e=>{console.error(e);process.exitCode=1;});
