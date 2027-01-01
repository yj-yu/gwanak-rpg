// node --expose-gc tests/texture-recovery.cjs
// The game may repaint a facade or replace a sign while a disk read is pending.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return src.slice(i,j);
}
function fixture(){
  return new Function(`
    const reg=new FinalizationRegistry(run=>run());
    const drops=[],lazies=new Set(),pics=new Set(),recs=[],all=new Set(),slim=new WeakMap(),window={};
    const kept=new WeakSet();
    const backT=new WeakMap(),ST={data:0,image:0,wake:0},gl={isContextLost:()=>false};
    const hold=(m,token)=>()=>drops.push(token),note=()=>{};
    const blobs=new Map(),reads=[],writes=[],req=v=>Promise.resolve(v),TIGHT=true;
    const V={bad:0,back:0,db:{transaction:()=>({objectStore:()=>({get(k){reads.push(k);return blobs.get(k);}})})}};
    let list=[],li=0;
    class HTMLCanvasElement{}
    class HTMLVideoElement{}
    ${part('const live=','/* 원본을 놓기')}
    let pixAt=0,beat=100,finish,resident=new WeakSet();
    const SID="session",R={properties:{get:t=>t}},tex={},db=V.db;
    V.n=V.bytes=0;V.q=[];
    V.db={transaction(k,mode){
      if(!mode)return db.transaction();
      const tx={objectStore:()=>({put:(v,key)=>{
        writes.push(v.buffer.byteLength);
        const copy=v.slice();
        finish=(ok=true)=>{finish=null;if(ok){blobs.set(key,copy);tx.oncomplete();}else tx.onabort();};
      }})};
      return tx;
    }};
    ${part('const VAULT_LIMIT=', 'function flushV()')}
    ${part('function letGo(','let cursor=')}
    ${part('let filling=', 'if(on("geo")||on("canvas"))addEventListener')}
    function drop(o,key){drop1({}, {source:{data:o}},key,{f:0x8058,w:128,h:64,d:1},key);}
    function write(o,abort=0){
      const r={n:1},t={source:{data:o},version:1,__webglTexture:tex};
      letGo(r,t,tex,{f:0x8058,w:128,h:o.data.length/512,d:1});
      return async lose=>{
        if(lose)resident=new WeakSet();
        while(finish){finish(!abort||writes.length!==abort);await Promise.resolve();}
        await Promise.resolve();return r.wait;
      };
    }
    return {write,writes,ST,V,blobs,reads,lazies,drops,drop,kept,restore(){filling=true;return refill({dispatchEvent(){}});}};
  `)();
}
const image=n=>new Uint8Array(32768).fill(n);
async function replace(direct=false){
  const h=fixture(),a=image(13),b=image(24);
  const o={data:a};
  h.drop(o,"before");
  if(direct)Object.defineProperty(o,"data",{value:b,configurable:true});else o.data=b;
  h.drop(o,"after");
  await h.restore();
  assert.equal(o.data[4],24,"a second upload of the same texture must win");
  assert.equal(h.ST.data,0);assert.deepEqual(h.drops,["before","after"]);
  assert.equal(h.V.bad,0);assert.equal(h.lazies.size,0);
}
async function replaceDuring(replace){
  const h=fixture(),o={data:image(12)},b=image(32);
  h.drop(o,"old");
  for(let i=0;i<5;i++){await new Promise(done=>setImmediate(done));global.gc();}
  let resolve;
  h.blobs.set("old",new Promise(f=>resolve=f));
  const recovery=h.restore();
  assert.deepEqual(h.reads,["old"]);
  for(let i=0;i<2;i++)assert.equal(o.data[4],0,"do not read from a retired device during refill");
  assert.equal(h.ST.wake,0);
  assert.equal(h.lazies.size,1,"the backup must remain pending");
  if(replace){o.data=b;h.drop(o,"new");}
  resolve(image(12));await recovery;
  assert.equal(o.data[4],replace?32:12,"restore the backup unless a newer upload won");
  assert.equal(h.V.bad,0);assert.deepEqual(h.drops,replace?["old","new"]:["old"]);
}
async function collect(){
  const h=fixture();
  function make(){const o={data:image(17)};h.drop(o,"unused");return new WeakRef(o);}
  const ref=make();
  for(let i=0;i<12;i++){await new Promise(done=>setImmediate(done));global.gc();}
  assert(!ref.deref(),"a pending cleanup kept the source texture alive");
  assert.equal(h.lazies.size,0);
  assert.equal(h.ST.data,0);
  assert.deepEqual(h.drops,["unused"]);
}
(async()=>{
  {
    const h=fixture(),o={data:image(15)},first=o.data;
    const done=h.write(o);
    h.kept.add(o);
    await done();
    assert.equal(h.lazies.size,0,"source claimed while the backup was pending");
    assert.equal(o.data,first);
    assert.equal(h.ST.data,0);
  }
  for(const lose of [false,true]){
    const h=fixture(),o={data:image(25)};
    assert.equal(await h.write(o)(lose),false);
    assert.equal(h.lazies.size,lose?0:1,"discard a write from an older graphics context");
    assert.equal(o.data[12],25);
  }
  {
    const h=fixture(),o={data:new Uint8Array(3*524288+512)};
    o.data[11]=100;o.data[524288+373]=82;o.data[o.data.length-1]=231;
    const done=h.write(o);
    assert(!h.lazies.size);
    assert.equal(await done(false),false);
    assert.deepEqual(h.writes,[524288,524288,524288,512]);
    assert.equal(h.lazies.size,1);
    for(const q of h.lazies)q.ref={deref:()=>undefined};
    await h.restore();
    assert.equal(h.V.back,1);assert.equal(h.ST.wake,0);assert.equal(h.V.bad,0);
    assert.deepEqual([o.data[11],o.data[524288+373],o.data.at(-1)],[100,82,231]);
  }
  for(const abort of [1,2]){
    const h=fixture(),a=new Uint8Array(1048576),o={data:a};
    assert.equal(await h.write(o,abort)(false),false);
    assert(h.V.readOnly&&h.V.db);assert.equal(o.data,a);assert(!h.lazies.size);
  }
  {
    const h=fixture(),o={data:new Uint8Array(1048576)},replacement=image(17);
    const done=h.write(o);o.data=replacement;await done(false);
    assert.equal(o.data,replacement);assert(!h.lazies.size);assert.equal(h.writes.length,1);
  }
  await replace();await replace(true);
  if(global.gc){await collect();await replaceDuring(false);await replaceDuring(true);}
  console.log("PASS: replaced textures"+(global.gc?", late disk reads and collection":""));
})().catch(e=>{console.error(e);process.exitCode=1;});
