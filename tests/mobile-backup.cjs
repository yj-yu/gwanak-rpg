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
    const gl={isContextLost:()=>false},seenA=new WeakMap(),slim=new WeakMap(),reg=null,ST={geo:0};
    const QS=new URLSearchParams(),now=()=>0,req=x=>Promise.resolve(x);
    const pics=new Set(),lazies=new Set(),recs=[],store=new Map(),batches=[],gets=[];
    let list=[],li=0,tx,released=0;
    ${part("function wakeA(","for(const P of [BA,IB]")}
    ${part("function unpackA(","const req=")}
    ${part("function keepA(","/* 그래픽이 되살아날 때")}
    ${part("let filling=", 'if(on("geo")||on("canvas"))addEventListener')}
    V.open=false;
    V.db={transaction(k,mode){
      const t={bytes:0,objectStore:()=>({
        put(data,k){t.bytes+=data.buffer.byteLength;store.set(k,data.slice());},
        get(k){gets.push(k);return store.get(k);}
      })};
      if(mode)tx=t;return t;
    }};
    function pin(o){
      keepA(o,o.array,()=>({read(){throw Error("retired graphics buffer");},drop(){released++;}}));
    }
    function flush(ok=true){
      tx=null;flushV();if(!tx)return;
      batches.push(tx.bytes);
      if(ok)tx.oncomplete();else tx.onabort();
    }
    function drain(){let limit=1000;while(V.q.length&&--limit)flush();if(!limit)throw Error("queue stalled");}
    return {pin,flush,drain,slim,pend,ST,V,batches,gets,released:()=>released,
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
  if(global.gc){
    const q=fixture();
    function build(){const o=road(Uint16Array,800000);q.pin(o);return new WeakRef(o);}
    const ref=build();
    for(let i=0;i<7;i++){await new Promise(setImmediate);global.gc();}
    assert(!ref.deref(),"queued work retained a discarded building");
    q.drain();
  }
  console.log("PASS mobile geometry backup",Math.max(...h.batches),"bytes peak transaction, replacements, abort, two restores");
})().catch(e=>{console.error(e);process.exitCode=1;});
