// node tests/kit-facade-wait.cjs
// Real façade layout and placement code with a clock and a queue we can advance.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-facade.js"),"utf8");
const packed=fs.readFileSync(require.resolve("../kit/facade-place.gz"));
const [header,...lines]=z.gunzipSync(packed).toString().split("\n"),J=JSON.parse(header);
async function world(busy,old=false){
  const B=[],b=J.b.map(([i,d,x,z,t,h])=>B[i]={i,c:[x,z],dong:d,top:t/100,h:h/100});
  for(const [i,dy,dh=0] of [[0,.85],[1,2.4],[2,3.5],[3,1.5,2],[4,.9,2],[5,.3]]){b[i].top+=dy;b[i].h+=dh;}
  const walls=JSON.parse(lines[6]),outline=walls.map(([x,z])=>[x+.004,z-.004]);
  if(old)outline[0][0]+=4.5;
  b[6].mesh={userData:{facadeOutline:outline}};
  const tasks=[],timers=new Map(),signals=[],copies=[];
  let ready;
  const api={n:0};
  const w={__g:{scene:{},B,P:{x:0,z:0}},BUILDINGS:{ready:true},ZoneEng:{ready:false},
    IdleMods:{ready(fn){ready=fn;}},Roads:{surfaceH(){return 0;}},
    BuildQueue:{get pending(){return tasks.length+(busy?7:0);},slices(name,step,distance){
      assert(Number.isFinite(distance()));tasks.push(step);
    }},
    Kit:{load:async()=>api,batch:()=>({n:0,put(id,x,y,z){assert(Number.isFinite(x+y+z));this.n++;},done(){},show(v){this.visible=v;}})},
    pako:{ungzip:z.gunzipSync}};
  const f=Function("window","document","location","Kit","Roads","BuildQueue","pako","fetch",
    "setInterval","clearInterval","dispatchEvent","CustomEvent","console","structuredClone",src);
  f(w,{},new URL("https://test.invalid/"),w.Kit,w.Roads,w.BuildQueue,w.pako,
    async()=>({ok:true,arrayBuffer:async()=>packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength)}),
    (fn,ms)=>{timers.set(ms,fn);return ms;},id=>timers.delete(id),
    e=>signals.push(e.type),class{constructor(t){this.type=t;}},{warn(e,m,x){throw x||m;}},
    busy?rows=>{copies.push(rows.length);return structuredClone(rows);}:undefined);
  await new Promise(resolve=>setImmediate(resolve));
  const F=w.KitFacade;assert(!F.error);assert(ready);
  function drain(){while(tasks.length)assert(tasks.shift()(Infinity));}
  function tick(n){for(let i=0;i<n;i++){timers.get(1000)?.();drain();}}
  function placed(i){return F.list.find(e=>e.b===b[i]);}
  drain();assert.equal(F.waiting().length,6);
  tick(20);assert(!placed(0),"modules pending");
  ready();tick(20);assert(!placed(0),"zone geometry pending");
  w.ZoneEng.ready=true;
  tick(3);b[5].top+=.45;tick(3);
  assert(!placed(5),"a changing building needs its own settling time");
  tick(12);
  assert(placed(0),"unrelated work must not block stable buildings");
  assert(Math.abs(placed(0).shift-.85)<1e-8);
  assert(Math.abs(placed(1).shift-2.4)<1e-8);
  assert.equal(placed(4).shift,0,"preserve small height-mismatch fallback");
  assert(Math.abs(placed(5).shift-.75)<1e-8);
  assert(!placed(2)&&!placed(3),"large mismatches must still be skipped");
  tick(22);
  assert(F.ready);assert.equal(F.stats.skipped.length,old?3:2);
  assert.equal(F.stats.skipped.includes(b[6].dong||b[6].i),old,"old rectangular walls must not float");
  assert.deepEqual(signals,["kitfacade:ready"]);
  assert.deepEqual(copies,busy?[2]:[],"only detach the two pending rows, once");
  assert(F.list.every(e=>e.line===null));
  const e=placed(0);b[0].collapsed=true;timers.get(400)();assert.equal(e.batch.visible,false);
  b[0].collapsed=false;timers.get(400)();assert.equal(e.batch.visible,true);
  b[2].top-=3.5;b[3].h-=2;tick(12);
  assert.equal(F.waiting().length,0);assert.equal(F.list.length,J.b.length-(old?1:0));
  assert.equal(F.stats.placed,J.n-(old?walls.reduce((n,t)=>n+t[4].p.length,0):0));assert.equal(signals.length,1);
  assert(!timers.has(1000));assert.deepEqual(copies,busy?[2]:[]);
  return F.stats.placed;
}
(async()=>{console.log("PASS busy and quiet",await world(true),await world(false),await world(true,true));})()
  .catch(e=>{console.error(e);process.exitCode=1;});
