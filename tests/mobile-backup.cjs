// node --expose-gc tests/mobile-backup.cjs
// Use the real geometry queue and refill with a controllable IndexedDB store.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);
}
function fixture(){
  return new Function(`
    const TIGHT=true,LEAN=true,window={__lean:true,__isMobile:true};
    const gl={isContextLost:()=>false},seenA=new WeakMap(),slim=new WeakMap(),ST={geo:0};
    const listeners=new Map(),reg={
      register(o,fn,key){listeners.set(key||fn,fn);},unregister(key){return listeners.delete(key);}
    };
    const QS=new URLSearchParams(),now=()=>0,req=x=>Promise.resolve(x);
    const pics=new Set(),lazies=new Set(),recs=[],store=new Map(),batches=[],gets=[];
    let list=[],li=0,tx,released=0;
    ${part("function wakeA(","for(const P of [BA,IB]")}
    ${part("function unpackA(","const req=")}
    ${part("const PAKO=","function foldNext(")}
    ${part("function keepA(","/* 그래픽이 되살아날 때")}
    ${part("let filling=", 'if(on("geo")||on("canvas"))addEventListener')}
    ${part("function watchBackup(", "async function openV(")}
    V.open=false;
    V.db={transaction(k,mode){
      const t={bytes:0,objectStore:()=>({
        put(data,k){t.bytes+=data.buffer.byteLength;store.set(k,data.slice());},
        get(k){gets.push(k);return store.get(k);}
      })};
      if(mode)tx=t;return t;
    }};
    const saved=watchBackup(V.db);
    let blocked=false,reopened=0;
    const indexedDB={open(){reopened++;if(blocked)throw Error("unavailable");return saved;}};
    function pin(o){
      keepA(o,o.array,()=>({read(){throw Error("retired graphics buffer");},drop(){released++;}}));
    }
    function flush(ok=true){
      tx=null;flushV();if(!tx)return;
      batches.push(tx.bytes);
      if(ok)tx.oncomplete();else tx.onabort();
    }
    function drain(){let limit=1000;while(V.q.length&&--limit)flush();if(!limit)throw Error("queue stalled");}
    return {pin,flush,drain,slim,pend,ST,V,batches,gets,all,registered:()=>listeners.size,released:()=>released,
      close:()=>V.db.onclose(),block:b=>blocked=b,reopened:()=>reopened,store,resume,
      restore(){filling=true;return refill({dispatchEvent(){}});}};
  `)();
}
const road=(K,n)=>({array:K.from({length:n},(_,i)=>i%197),version:2});
(async()=>{
  const h=fixture(),a=road(Float32Array,720043),b=road(Uint16Array,60607);
  const before=a.array.slice(),other=b.array.slice();
  h.pin(a);h.pin(b);h.flush();
  assert(h.batches[0]<=524288,"the first large mesh was copied all at once");
  assert(!h.slim.has(a)&&h.pend.has(a),"the original stays live through the last chunk");
  h.drain();
  assert(Math.max(...h.batches)<=524288,"each storage transaction fits the budget");
  for(const o of [a,b])h.slim.get(o).ref={deref:()=>undefined};
  await h.restore();
  assert.deepEqual(a.array,before);assert.deepEqual(b.array,other);
  assert.equal(h.V.back,2);assert.equal(h.V.bad,0);assert.equal(h.ST.geo,0);assert.equal(h.released(),2);
  const writes=h.batches.length;h.pin(a);assert(h.slim.has(a));
  assert.equal(h.batches.length,writes,"a second visit reuses its backup");
  const old=road(Uint16Array,619100);h.pin(old);h.flush();
  old.array=old.array.slice();old.array[15]=250;h.drain();
  assert(!h.slim.has(old)&&!h.pend.has(old));
  const changed=road(Float32Array,630000);h.pin(changed);h.flush();
  changed.array[3]=900;changed.version++;h.drain();assert(!h.slim.has(changed));
  const last=road(Float32Array,391003),queued=road(Uint8Array,15512);
  h.pin(last);h.pin(queued);h.flush();h.flush(false);
  assert(!h.slim.has(last)&&!h.pend.has(last)&&!h.pend.has(queued));
  assert(h.V.db&&h.V.readOnly&&!h.V.busy&&h.V.q.length===0);
  h.slim.get(a).ref={deref:()=>undefined};await h.restore();
  assert.deepEqual(a.array,before,"a failed write must leave earlier backups readable");
  assert.equal(old.array[15],250);assert.equal(changed.array[3],900);
  // Recovering an unchanged geometry after quota exhaustion should not
  // need another write or an additional in-memory backup. Try three losses.
  const committed=h.batches.length,reads=h.gets.length;
  for(let round=0;round<3;round++){
    h.pin(a);h.pin(b);h.drain();
    assert.equal(h.all.size,2,"read-only storage can still restore both meshes");
    assert.equal(h.batches.length,committed);
    for(const o of [a,b])h.slim.get(o).ref={deref:()=>undefined};
    assert(await h.restore());
    assert.deepEqual(a.array,before);assert.deepEqual(b.array,other);
    assert.equal(h.registered(),0);assert.equal(h.all.size,0);
  }
  assert.equal(h.gets.length-reads,3*(Math.ceil(before.byteLength/524288)+1));
  // No new backup is possible here. Never drop changed or replaced data.
  a.array[1]=5;a.version++;
  b.array=b.array.slice();b.array[2]=237;
  h.pin(a);h.pin(b);h.pin(queued);h.drain();
  assert.equal(h.all.size,0);assert.equal(h.V.q.length,0);
  assert.equal(a.array[1],5);assert.equal(b.array[2],237);
  assert.equal(h.batches.length,committed);
  const offline=fixture(),mesh=road(Float32Array,9000);
  offline.pin(mesh);offline.drain();await offline.restore();
  offline.close();offline.pin(mesh);
  assert(!offline.slim.has(mesh),"do not rely on a disconnected store");
  console.log("PASS three read-only recoveries, no new writes, changed and disconnected arrays kept");
  for(const cause of ["closed","unavailable","missing","live"]){
    const z=fixture(),roadA=road(Uint16Array,4096),roadB=road(Float32Array,171100);
    const orig=roadB.array.slice();
    z.pin(roadA);z.pin(roadB);z.drain();
    const entries=[...z.store.entries()];
    if(cause!=="live")z.slim.get(roadB).ref={deref:()=>undefined};
    if(cause==="missing")z.store.delete(entries.at(-1)[0]);
    else z.close();
    z.block(cause==="unavailable"||cause==="live");
    const cv=new EventTarget(),events=[];
    let retry;
    cv.addEventListener("webglcontextrestored",()=>events.push("ready"));
    cv.addEventListener("gwrestoreblocked",e=>{events.push("retry");retry=e.detail;});
    await z.resume(cv);
    if(cause==="unavailable"||cause==="missing"){
      assert.deepEqual(events,["retry"]);assert(z.slim.has(roadB));
      assert(!z.slim.has(roadA),"a live original needs no database");
      z.block(false);
      if(cause==="missing")z.store.set(...entries.at(-1));
      await retry();assert.deepEqual(events,["retry","ready"]);
    }else assert.deepEqual(events,["ready"]);
    assert.equal(z.reopened(),cause==="missing"?0:cause==="unavailable"?2:1);
    assert.equal(z.V.bad,0);assert.equal(z.V.back,2);assert.equal(z.released(),2);
    assert.deepEqual(roadB.array,orig);
    assert.equal(z.store.size,entries.length,"same session backups survive reconnect");
  }
  console.log("PASS closed connection, unavailable storage, missing page, direct retry and live references");
  const churn=fixture(),lane=road(Float32Array,12019);
  const live=lane.array;
  for(let i=0;i<240;i++){
    churn.pin(lane);churn.drain();
    assert.equal(lane.array,live);
  }
  churn.pin(lane);churn.drain();
  churn.slim.get(lane).ref={deref:()=>undefined};
  console.log("after 240 accesses",churn.all.size,"recovery entries",churn.registered(),"active finalizers");
  await churn.restore();
  console.log("cold reads",churn.gets.length,"remaining",churn.all.size,churn.registered());
  assert.equal(churn.gets.length,1);
  assert.equal(churn.registered(),0);
  assert.equal(churn.all.size,0);
  assert.equal(churn.released(),241);
  assert.deepEqual(lane.array,live);
  churn.pin(lane);churn.drain();
  lane.array=new Float32Array(live);
  assert.equal(churn.registered(),0);
  assert.equal(churn.all.size,0);
  if(global.gc){
    const q=fixture();
    function build(){const o=road(Uint16Array,800000);q.pin(o);return new WeakRef(o);}
    const ref=build();
    for(let i=0;i<7;i++){await new Promise(setImmediate);global.gc();}
    assert(!ref.deref(),"queued work retained a discarded building");
    q.drain();
  }
  console.log("PASS mobile geometry backup",Math.max(...h.batches),"bytes peak transaction, replacements, abort and repeated restores");
})().catch(e=>{console.error(e);process.exitCode=1;});
