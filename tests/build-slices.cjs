// node tests/build-slices.cjs
// The scheduler is shared by near facades and background street dressing.
"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../perf.js"),"utf8");
const a=src.indexOf("const BUDGET=MOBILE"),b=src.indexOf("/*",src.indexOf("stats(){return {done:st.done",a));
assert(a>0&&b>a);
function test({mobile=false,off=false,loading=false}={}){
  const frames=[],timers=[],ctx={MOBILE:mobile,traceBuilds:false,QS:new URLSearchParams(off?"bq=0":""),
    document:{hidden:false,getElementById:()=>({hidden:!loading}),addEventListener(){}},
    now:()=>time,requestAnimationFrame:cb=>frames.push(cb),setTimeout:(cb,ms)=>timers.push([cb,ms]),clearTimeout(){}};
  let time=0;
  ctx.window=ctx;
  vm.createContext(ctx);
  // Observe list entries by identity in this VM only. Exclude profiling tuples.
  vm.runInContext(`const refs=new Set(),push=Array.prototype.push,sort=Array.prototype.sort;
    var samples=0,sorts=0;
    Array.prototype.push=function(v){
      if(v&&(v.job?.step||v.step)){refs.add(v);samples++;}
      return push.apply(this,arguments);
    };
    Array.prototype.sort=function(){sorts++;return sort.apply(this,arguments);};
  `+src.slice(a,b),ctx);
  const next=(gap=16)=>{time+=gap;assert(frames.length);frames.shift()();};
  return {q:ctx.BuildQueue,next,frames,timers,spend:n=>{time+=n;},counts:()=>[vm.runInContext("refs.size",ctx),ctx.samples,ctx.sorts]};
}
{
  const t=test(),out=[];
  let far=Infinity;
  const run=(k,finish=true)=>()=>{out.push(k);return finish;};
  t.q.slices("late",run(4));
  t.q.slices("dormant",run(5),()=>far);
  t.q.slices("right",run(2),()=>6);
  t.q.slices("left",run(3),()=>6);
  t.q.slices("nearest",()=>{out.push(1);t.spend(3);return true;},()=>0);
  assert.equal(t.q.nearPending(7),3);assert.equal(t.q.pending,4);
  t.next();assert.deepEqual(out,[1]);
  t.next();assert.deepEqual(out,[1,2,3,4]);
  assert.equal(t.q.pending,0);
  t.next();assert.equal(t.timers.length,1);assert.equal(t.timers[0][1],250);
  far=2;t.timers.shift()[0]();t.next();
  assert.deepEqual(out,[1,2,3,4,5]);assert.equal(t.q.stats().done,5);
}
{
  const t=test({mobile:true});let calls=0;
  t.q.slices("phone",()=>{calls++;t.spend(3);return calls===2;});
  for(let i=0;i<3;i++)t.next(40);
  assert.equal(calls,0);t.next(40);assert.equal(calls,1);
  t.next();t.next();assert.equal(calls,2);
}
{
  const t=test({off:true});let count=0;
  t.q.slices("immediate",()=>++count===2);assert.equal(count,2);assert.equal(t.q.pending,0);
}
{
  const t=test({mobile:true,loading:true});let run=0;
  const n=32,frames=80;
  for(let k=0;k<n;k++)t.q.slices("part"+k,()=>{run++;return false;});
  for(let k=0;k<frames;k++)t.next();
  assert.equal(run,n*frames);
  const [objects,queued,sorts]=t.counts();
  assert(objects<=n,"queue created "+objects+" temporary entries for "+n+" jobs");
  assert.equal(sorts,0,"already ordered work sorted again");
  console.log("PASS slices, distance, stable ties, frame budgets and dormant owners",objects,queued,sorts);
}
