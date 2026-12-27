// node tests/bike-handoff.cjs
// Simulate idle scripts arriving after the loading fallback, including an outstanding model request.
"use strict";
const T=require("../three.min.js"),fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../bike-rack.js"),"utf8");
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function run(street,pending,waiting=false,player=false){
  let deliver,seq=0,shared=0,stand=0,builds=0;
  const jobs=new Map(),scene=new T.Scene(),G={scene,P:{x:0,z:0},standingHeight:()=>0,buildingAt:()=>false};
  const shape={id:"rack",geometry:new T.BoxGeometry(),material:new T.MeshBasicMaterial()};
  for(const a of [shape.geometry,shape.material])a.addEventListener("dispose",()=>shared++);
  const rows=[{id:"test",k:"rack",x:0,z:0},{id:"pm",k:"pm",x:15,z:0}];
  const ctx={THREE:T,console,__g:G,Kit:{off:false},requestIdleCallback:f=>f(),requestAnimationFrame(){},
    setInterval(f,ms){jobs.set(++seq,{f,ms});return seq;},clearInterval(k){jobs.delete(k);},
    fetch:async()=>({ok:true,json:async()=>({spots:rows})}),
    AssetLib:{get(){return pending?new Promise(resolve=>{deliver=resolve;}):shape;}},
    Move:{on(){},buildVehicle(){builds++;return new T.Mesh(shape.geometry,shape.material);}}};
  if(street)ctx.StreetProps={material:shape.material,shapes:{rack(){
    const g=new T.BoxGeometry();g.addEventListener("dispose",()=>stand++);return g;
  }}};
  if(waiting)ctx.KitYard={state:"wait"};
  if(player){ctx.__rpg={started:true};G.P.x=300;}
  ctx.window=ctx;vm.runInNewContext(code,ctx);await tick();
  const api=ctx.BikeRack,old=()=>scene.children.filter(o=>o.name.startsWith("bikeRack:"));
  assert(api.ready);assert.equal(old().length,0);
  // A loaded module can still be waiting in the background queue.
  const second=()=>{for(const j of [...jobs.values()])if(j.ms===1000)j.f();};
  if(player){
    second();await tick();assert.equal(old().length,0);
    G.P.x=0;G.P.inside=true;second();await tick();assert.equal(old().length,0);
    G.P.inside=false;
  }else for(let k=0;k<90;k++)second();
  await tick();assert.equal(old().length,0);
  second();second();
  await tick();
  assert.equal(old().length,pending?0:4);
  const due=rows.reduce((n,row)=>n+Object.values(api.stock(row)).reduce((a,b)=>a+b,0),0);
  if(!pending){assert.equal(api.props().placed,due);assert.equal(api.offer(0,0)?.id,'test');}
  let disposed=0,local=0;
  for(const o of old()){
    o.addEventListener("dispose",()=>disposed++);
    if(o.material!==shape.material)for(const a of [o.geometry,o.material])a.addEventListener("dispose",()=>local++);
  }
  const yard=ctx.KitYard={face:()=>0,park:(k,x,z)=>({x,z,show(){}}),
    rack:(x,z,a,opt)=>Array.from({length:opt.share},(_,i)=>({x:x+i*.8,z,show(){}}))};
  for(const _ of api.kit(yard)){}
  if(pending){assert(deliver);deliver(shape);}
  await tick();
  assert.equal(old().length,0,"the fallback is still in the scene");
  assert.equal(disposed,pending?0:4);
  assert.equal(local,pending?0:6);
  assert.equal(stand,+street);
  assert.equal(shared,0,"cached model or shared material disposed");
  assert.equal(builds,pending?0:3);
  assert.equal(api.props().placed,due);assert.equal(api.offer(0,0).id,"test");
  assert.equal(scene.children.filter(o=>o.name==="bikeRackPaint").length,1);
  assert.deepEqual([...jobs.values()].map(j=>j.ms),[600]);
}
(async()=>{
  await run(true,false,true,true);
  await run(true,false,true);await run(false,true,true);
  await run(false,false);await run(true,false);await run(false,true);
  console.log("PASS late yard, street and asset rack ownership, pending request and one timer");
})().catch(e=>{console.error(e);process.exitCode=1;});
