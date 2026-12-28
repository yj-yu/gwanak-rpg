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
// The five road lots are requested on approach. Keep them out of the
// entry barrier, after immediate work but ahead of unrelated decoration.
{
  const road=fs.readFileSync(require.resolve("../roads.js"),"utf8");
  const start=road.indexOf("const campusParking="),end=road.indexOf("installTerrain?.();",start);
  assert(start>0&&end>start);
  const create=Function("G","CampusCars","AssetLib","EngineeringRoads","LOW",`
    const root={},window={AssetLib,EngineeringRoads},API={surfaceH:()=>11};
    const spot=(x,z)=>[{x,z,ry:0}];
    const libraryStalls=spot(138,358),lectureStalls=spot(239,-167),instrumentStalls=spot(300,682);
    const nearestSample=()=>({c:{},s:1}),cwNear=()=>false;
    const at=()=>({x:16,z:899,nx:0,nz:1,a:{h:2},tx:0,tz:1});
    ${road.slice(start,end)}
  `);
  for(const mobile of [false,true]){
    const t=test({mobile}),lots=[],order=[],G={camera:{position:{x:138,z:358}}};
    const work=x=>()=>{order.push(x);t.spend(4);return true;};
    const fleet={place(parent,poses,shadow,far,distance){
      assert.equal(shadow,!mobile);
      assert.equal(far,undefined);
      assert(poses.length&&poses.every(p=>p.y===11.04&&p.rx===0));
      t.q.slices("PARKED-CARS",work(poses[0].x),distance);
    }};
    create(G,fleet,{near:(x,z,r,fn)=>{assert.equal(r,190);lots.push(fn);}},
      {stalls310:[{x:32,z:1458,ry:1.5}]},mobile);
    assert.equal(lots.length,5);
    assert.equal(t.q.pending,0);
    t.q.slices("background",work("late"));
    for(const add of lots)add();
    assert.equal(t.q.nearPending(300),0);
    t.q.slices("visible",work("near"),()=>35);
    G.camera.position={x:26.7,z:1458};
    for(let k=0;k<20&&order.length<7;k++)t.next();
    assert.deepEqual(order.slice(0,2),["near",32]);
    assert.equal(order.at(-1),"late");
    assert.equal(order.length,7);
  }
}
// The street index and shared racks are prerequisites for replacing temporary rentals.
// They must keep yielding without getting stuck behind an outlying building.
{
  const yard=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
  const first=yard.indexOf("function run(name,gen)"),end=yard.indexOf("const hash=",first);
  assert(first>=0&&end>first);
  const create=new Function("window","performance","const BuildQueue=window.BuildQueue;"+yard.slice(first,end)+"return run;");
  for(const mobile of [false,true]){
    const t=test({mobile}),q=t.q,events=[];
    const run=create({BuildQueue:q},{now:()=>Infinity});
    q.slices("outlying",()=>{events.push("far");t.spend(5);return false;},()=>900);
    q.slices("active",()=>{events.push("close");t.spend(5);return true;},()=>35);
    const one=function*(name){events.push(name);t.spend(5);};
    run("more",one("extra"));run("index",one("index"));run("racks",one("racks"));
    assert.equal(q.nearPending(300),1);
    for(let i=0;i<24&&events.length<4;i++)t.next();
    assert.deepEqual(events,["close","index","racks","far"]);
  }
  const t=test({off:true}),hits=[];
  const run=create({BuildQueue:t.q},{now:()=>0});
  run("index",(function*(){hits.push(1);yield;hits.push(2);})());
  assert.deepEqual(hits,[1,2]);
}
// The placement index gates even the zone under the camera. Distant scenery
// must not keep that prerequisite behind an unlimited number of distant jobs.
{
  const dress=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
  const between=(left,right)=>{
    const i=dress.indexOf(left),j=dress.indexOf(right,i+1);
    assert(i>=0&&j>i,left);return dress.slice(i,j);
  };
  const mask=between('run("DRESS-masks"',";if(my!==gen)return;pools()");
  const init=Function("window","masks","LOW","performance",
    "const BuildQueue=window.BuildQueue;"+
    between("const Q=LOW","const SP=")+between("const run=(name,steps,dist)","const rng=")+
    "new Promise(ok=>"+mask+";");
  for(const mobile of [false,true]){
    const t=test({mobile}),log=[],q=t.q;
    q.slices("far",()=>{log.push("far");t.spend(4);return false;},()=>900);
    q.slices("near",()=>{log.push("near");t.spend(4);return true;},()=>15);
    let now=0;
    init({BuildQueue:q},function*(){log.push("mask");now+=4;t.spend(4);yield;log.push("done");},mobile,{now:()=>now});
    assert.equal(q.nearPending(300),1,"placement must not extend first-screen waiting");
    for(let i=0;i<20&&log.length<2;i++)t.next();
    assert.deepEqual(log.slice(0,2),["near","mask"]);
  }
  const t=test({off:true}),hits=[];
  init({BuildQueue:t.q},function*(){hits.push(0);yield;hits.push(1);},true,{now:()=>0});
  assert.deepEqual(hits,[0,1],"bq=0 keeps the synchronous comparison");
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
