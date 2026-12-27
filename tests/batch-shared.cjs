// node tests/batch-shared.cjs
// Use the real retire queue and four-second callback, with a small renderer stub.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../static-batch.js"),"utf8");
function part(start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i);
  assert(i>=0&&j>i,start);return src.slice(i,j);
}
const make=new Function(`
  const MD=false,API={off:false,groups:[]},root={},jobs=[],uses=new WeakMap(),owners=new WeakMap(),G={scene:{}};
  const window={DrawGate:{still:()=>still}},document={hidden:false};
  const Veiled=class{},meshes=new Set();
  const iterator=meshes[Symbol.iterator].bind(meshes);
  let next,still=true,visits=0;
  meshes[Symbol.iterator]=()=>{visits+=meshes.size;return iterator();};
  const setInterval=(f,ms)=>{if(ms===4000)next=f;};
  function adopt(r){r.adopted=true;}
  ${part("const matches=r=>","function veil(")}
  ${part("function veil(","// 묶음이 정점을")}
  ${part("/* 여럿이 나눠 쓰는","API.scan=")}
  ${part("let pass=0;","function start(){")}
  function add(g){
    const o={geometry:g,layers:{mask:1}},r={o,g,on:false,iv:0,pv:0,dark:[]};
    if(!uses.has(g))for(const a of [...Object.values(g.attributes),g.index])
      if(a)owners.set(a,(owners.get(a)||0)+1);
    uses.set(g,1+(uses.get(g)||0));meshes.add(r);return r;
  }
  return {add,veil,API,jobs,quiet:v=>{still=v;},flush(){while(trash.length)sweep();},
    tick(){next();},visits:()=>visits};
`);
const shape=(uv={})=>({attributes:{position:{count:3,version:0},normal:{},uv},index:{count:3},
  releases:0,dispose(){this.releases++;}});
const m=make(),uv={},a=shape(uv),b=shape(uv),c=shape(),single=shape(),changed=shape();
const [a1,a2,b1,c1,c2,r,replaced]=[a,a,b,c,c,single,changed].map(m.add);
for(const e of [a1,b1,c1,c2,r,replaced])m.veil(e,true);
replaced.o.geometry=shape();
m.flush();
m.quiet(false);m.tick();assert.equal(c.releases,0);
m.quiet(true);m.jobs.push(1);m.tick();assert.equal(c.releases,0);
m.jobs.pop();m.tick();
assert.equal(c.releases,1);
assert.equal(a.releases+b.releases,0,"a visible owner still uses the common UV array");
m.veil(a2,true);m.flush();
m.API.off=true;m.tick();assert.equal(a.releases,0);
m.API.off=false;m.tick();
assert.equal(a.releases,1);assert.equal(b.releases,1);
assert.equal(single.releases,1,"the sole owner was already retired in the small queue");
assert(!replaced.adopted,"a replacement must not transfer an obsolete geometry");
const visits=m.visits();
for(let k=0;k<30;k++)m.tick();
assert.equal(m.visits(),visits,"stationary and unchanged batches should not be rescanned");

const memory=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const line=memory.split("\n").find(s=>s.includes("const rough=calm"));
assert(line);
const pressure=new Function("window","calm","fast",line+"return rough;");
const before=m.visits();
for(let i=0;i<240;i++){
  if(i===60||i===110)m.jobs.push(i);
  if(i===170||i===220)m.jobs.pop();
  assert.equal(pressure({StaticBatch:m.API},12,false),m.jobs.length!==0);
}
assert.equal(pressure({},12,false),false);
assert.equal(pressure({StaticBatch:m.API},4,false),true);
assert.equal(pressure({StaticBatch:m.API,__settling:true},4,true),false);
assert.equal(m.visits(),before,"reading queue length must not rescan all meshes");
assert.equal(m.API.stats().meshes,7,"manual stats still available");
console.log("PASS: shared geometry waits for every owner, and unchanged batches do not repeat retirement");
