// node tests/geometry-ownership.cjs
// A distant attribute can be offered to a batch during compression, or while
// its backup write is still pending. Exercise the real compressor and handoff.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i);
  assert(i>=0&&j>i,start);return src.slice(i,j);
}
const d=new Function("pako",`
  "use strict";
  const API={},window={pako,CompressionStream},ST={geo:0,wake:0},on=()=>true,now=()=>time;
  let time=0,round=1,arrB=0,filling=false;
  let lost=false,interrupt=false;
  const LEAN=true,TIGHT=true,T={StaticDrawUsage:35044},gl={isContextLost:()=>lost,isBuffer:b=>!!b?.valid},note=()=>{};
  const bufOf=new WeakMap(),slim=new WeakMap(),seenA=new WeakMap(),uploaded=v=>bufOf.get(v),reg=null;
  let resident=new WeakSet(),completed;
  const fast=false,QS=new URLSearchParams();
  // Use the game's worker code and byte transform. Only the message transport
  // is in process, so this test does not need a browser to run.
  class Worker {
    constructor(url){
      this.handle=new Function("postMessage","let onmessage;("+squash+")();return onmessage;")(
        data=>{this.onmessage({data});completed();});
    }
    postMessage(data){
      if(interrupt){interrupt=false;queueMicrotask(()=>{this.onmessage({data:{id:data.id,err:"interrupted"}});completed();});return;}
      this.handle({data});
    }
    terminate(){}
  }
  ${part("function wakeA(","for(const P of [BA,IB]")}
  ${part("function unpackA(","const req=")}
  const tx={objectStore:()=>({put(){}})};
  V.db={transaction:()=>tx};
  ${part("function keepA(","/* 그래픽이 되살아날 때")}
  ${part("API.peek=","API.slim=")}
  ${part("let folding=","API.adopt=")}
  ${part("API.adopt=","\n/*")}
  const scan=(o,valid=false)=>{bufOf.set(o.array,{valid});lookA(o,2000,false);time+=5000;round++;lookA(o,2000,false);};
  return {scan,ST,staticSource:API.staticSource,interrupt(){interrupt=true;},support(ok){window.CompressionStream=ok?CompressionStream:null;},
    retire(a,drop){
      slimA(a,()=>{throw Error("GPU readback");},drop);
      hand();
      return new Promise(done=>{completed=done;easeOne(a,slim.get(a));});
    },
    batchView:API.batchView||(a=>a.array),lost:b=>{lost=b;},uploaded(o){bufOf.set(o.array,{});},offline(){V.open=false;V.db=null;window.__lean=true;},foldQ,next:()=>new Promise(done=>{completed=done;foldNext();}),fill:v=>{filling=v;},flush:()=>{flushV();tx.oncomplete();},fold:(o,v)=>new Promise(done=>{completed=done;fold(o,v);}),slim,pend,adopt:API.adopt,unadopt:a=>API.unadopt({attributes:{position:a}}),tracked:()=>all.size,lose:()=>{resident=new WeakSet();}};
`)(require("../vendor/pako-inflate.min.js"));
const attr=()=>({array:Float32Array.from({length:49152},(_,i)=>(i&15)/16),version:0});
const offer=(a,read)=>d.adopt({attributes:{position:a}},{position:read});
const invalid=()=>{throw Error("read from retired buffer");};
(async()=>{
  const a=attr(),before=a.array.slice(),task=d.fold(a,a.array);
  assert(d.pend.has(a));
  assert.doesNotThrow(()=>offer(a,invalid));
  await task;
  assert(!d.pend.has(a));
  const backup=d.slim.get(a);assert(backup);
  offer(a,invalid);
  assert.deepEqual(backup.read(),before,"the compressed copy must survive adoption");

  // Reading a cold vertex stream for a static upload doesn't give it back
  // to the owning mesh. Re-use the same view while a reader still has it.
  const packed=attr(),expected=packed.array.slice();
  await d.fold(packed,packed.array);
  const cold=d.slim.get(packed);assert(cold?.packed);
  const hot=d.ST.wake,bytes=d.ST.geo,unfold=d.ST.unfold||0;
  cold.ref={deref:()=>undefined};
  const v=d.batchView(packed);
  assert.deepEqual(v,expected);
  assert.equal(d.slim.get(packed),cold,"read-only upload retained the expanded vertex array");
  assert.equal(d.batchView(packed),v);
  assert.equal(d.ST.unfold,unfold+1);
  assert.equal(d.ST.wake,hot);assert.equal(d.ST.geo,bytes);
  offer(packed,invalid);
  cold.ref={deref:()=>undefined};
  d.lost(true);assert.equal(d.batchView(packed)[5],0);
  assert.equal(d.slim.get(packed),cold);
  d.lost(false);
  assert.deepEqual(d.batchView(packed),expected);
  const v2=packed.array;
  assert(!d.slim.has(packed));
  assert.deepEqual(v2,expected);v2[3]=77;
  assert.equal(d.batchView(packed)[3],77);
  const deferred=attr();offer(deferred,invalid);d.flush();
  const deferredBackup=d.slim.get(deferred);
  deferredBackup.ref={deref:()=>undefined};
  d.fill(true);
  assert.equal(deferred.array[5],0,"no access to a retired vertex buffer during refill");
  assert.equal(d.slim.get(deferred),deferredBackup,"keep waiting for backup");
  backup.ref={deref:()=>undefined};
  assert.deepEqual(a.array,before,"compressed bytes need no GPU");
  d.fill(false);
  deferred.array=before.slice();
  assert.deepEqual(deferred.array,before);
  const disk=attr();offer(disk,invalid);d.flush();
  const key=d.slim.get(disk).key;
  assert.deepEqual(disk.array,before);
  offer(disk,invalid);
  assert.equal(d.slim.get(disk).key,key,"unchanged vertices reuse their stored copy");
  disk.array=before.slice();disk.array[20]=57;offer(disk,invalid);
  assert(d.pend.has(disk),"the replacement needs its own backup");
  d.flush();assert.notEqual(d.slim.get(disk).key,key);
  // An equal-size replacement may have the same version. Force the
  // cold read path without relying on the timing of the garbage collector.
  const road=attr(),exact=road.array.slice();
  await d.fold(road,road.array);
  for(let i=0;i<3;i++){
    const s=d.slim.get(road);assert(s?.packed);
    s.ref={deref:()=>undefined};
    assert.deepEqual(road.array,exact);
    d.scan(road);
  }
  const changed=exact.slice();changed[20]=57;
  road.array=changed;d.scan(road);
  assert(!d.slim.has(road),"a replacement must never reuse a different array's compressed copy");
  assert(d.ST.foldTo>=0&&d.ST.fold>=0,"revisiting the same building must not double-count decompression");
  const b=attr();offer(b,invalid);
  const pending=d.pend.get(b);assert(pending);
  d.lose();assert(!pending.how(),"an upload from a lost context cannot discard the original");
  assert.deepEqual(b.array,before);
  const c=attr(),live=()=>before;
  offer(c,invalid);offer(c,live);
  assert.equal(d.pend.get(c).how().read,live,"pending storage writes can still switch to a live batch");
  d.unadopt(c);
  assert.equal(d.pend.get(c).how(),null,"cancel a handoff to a retired batch");
  d.flush();assert(!d.slim.has(c));
  const copy=attr(),base=d.tracked();let reads=0;
  offer(copy,()=>{reads++;return before.slice();});d.flush();
  assert.equal(d.tracked(),base+1);
  d.slim.get(copy).ref={deref:()=>undefined};
  d.unadopt(copy);d.unadopt(copy);
  assert.equal(reads,1);assert.deepEqual(copy.array,before);
  assert.equal(d.tracked(),base,"retirement unregisters recovery callbacks");
  assert.equal(d.foldQ.filter(w=>w.deref()===copy).length,1);
  await d.next();
  assert(d.slim.get(copy)?.packed,"keep a recoverable copy after the batch leaves");
  {
    // A dressing cell can need its original streams again after a late roof
    // change. Packed data can supply them even with no GPU or live weak ref.
    const T=require("../three.min.js"),source=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
    const i=source.indexOf("const SC="),j=source.indexOf("\n/*",source.indexOf("function mergeSolid("));
    assert(i>0&&j>i);
    const {Bag,merge}=new Function("T","window",`
      const root=new T.Group(),LOW=true,mSolid=new T.MeshBasicMaterial(),
        mSolidDepth=null,cnt=()=>{},Q={solid:450},_c=new T.Color();
      ${source.slice(i,j)}
      return {Bag,merge:mergeSolid};
    `)(T,{MemDiet:d});
    const bag=new Bag();
    for(let k=0;k<768;k++)bag.quad([0,0,0],[1,0,0],[1,2,0],[0,2,0],0xbac9df,k%6);
    const cell={chunks:[bag.pack(),bag.pack()]};
    merge(cell);
    const g=cell.mesh.geometry,bufs=Object.values(g.attributes).map(a=>a.array.slice());
    for(const [k,key] of [["p","position"],["n","normal"],["c","color"],["d","aD"]]){
      const a=g.attributes[key],raw=a.array;
      await d.fold(a,raw);
      const packed=d.slim.get(a);
      assert(packed?.packed);
      assert(!cell.chunks.some(q=>q[k]?.buffer===raw.buffer),"chunk still pins packed "+key);
      assert.equal(cell.sources[k].raw,null,"cell handle pins "+key);
      packed.ref={deref(){}};
    }
    const count=d.ST.unfold||0,ix=g.index.array.slice(),version=g.index.version;
    await d.fold(g.index,g.index.array);
    assert(d.slim.get(g.index)?.packed);
    d.lost(true);
    cell.chunks[0].gone=true;merge(cell);
    assert.equal((d.ST.unfold||0)-count,0,"hiding a roof decoded the whole cell");
    assert.equal(cell.mesh.geometry,g);
    assert.equal(g.index.version,version+1);
    assert.equal(g.drawRange.count,ix.length/2);
    assert.deepEqual(g.index.array.slice(0,g.drawRange.count),ix.slice(ix.length/2));
    cell.chunks[1].gone=true;merge(cell);
    assert.equal(g.drawRange.count,0);
    cell.chunks[0].gone=cell.chunks[1].gone=false;merge(cell);
    assert.deepEqual(g.index.array,ix);
    assert.equal((d.ST.unfold||0)-count,0);
    // A late addition changes the geometry, unlike a visibility toggle.
    const triangle=new Bag();
    triangle.tri([0,1,2],[0,2,3],[3,2,1],0xabc123);
    cell.chunks.push(triangle.pack());merge(cell);
    assert.equal((d.ST.unfold||0)-count,4,"one decode per stream, regardless of roof count");
    assert.equal(cell.mesh.geometry.index.count,ix.length+3);
    d.lost(false);
    Object.values(cell.mesh.geometry.attributes).forEach((a,i)=>{
      assert.deepEqual(a.array.slice(0,-9),bufs[i]);
    });
    // A disk/GPU handoff cannot replace the CPU copy needed during loss.
    const gpu=attr(),raw=gpu.array,retained=d.staticSource(gpu);
    offer(gpu,invalid);d.flush();assert(d.slim.has(gpu));d.lost(true);
    assert.equal(retained.read(),raw);
    d.lost(false);
    const retiring=attr(),back=d.staticSource(retiring),original=retiring.array.slice();
    let drops=0;
    await d.retire(retiring,()=>drops++);
    assert.equal(drops,1);
    assert.equal(back.raw,null,"a GPU backup later converted to a CPU decoder");
    d.slim.get(retiring).ref={deref(){}};
    assert.deepEqual(back.read(),original);
    const replacement=attr(),old=replacement.array,stale=d.staticSource(replacement);
    replacement.array=old.slice();replacement.array[4]=9;
    await d.fold(replacement,replacement.array);
    assert.equal(stale.read(),old,"replacement cannot take over an earlier source");
  }
  // Cold world kits still supply standalone meshes to moving objects.
  {
    const kit=fs.readFileSync(require.resolve("../kit.js"),"utf8");
    const world={THREE:require("../three.min.js"),MemDiet:d};
    const cut=kit.indexOf("(function go(n)");
    assert(cut>0);
    new Function("window","location","document","addEventListener",
      kit.slice(0,cut)+"API.family=(v,s)=>new Family('yard',parse(v),s);})();")(
        world,{href:"https://local.invalid/",search:""},{},()=>{});
    const raw=require("node:zlib").gunzipSync(fs.readFileSync(require.resolve("../kit/yard.kit.gz")));
    const bytes=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
    const K=world.Kit,f=K.family(bytes),g=f.geo,arm=()=>K.geometry(f,"bench-back",1,[2,1,1]);
    const ref=arm(),slots=g.attributes;
    assert(ref.index.count>0);
    const keys={P:slots.position,N:slots.normal,C:slots.aC,X:slots.aT,idx:g.index};
    for(const [k,a] of Object.entries(keys)){
      assert.equal(f.D[k],a.array);
      const original=a.array.slice();
      await d.fold(a,a.array);
      const s=d.slim.get(a);assert(s?.packed,k);
      s.ref={deref(){}};
      assert(!Object.getOwnPropertyDescriptor(f.D,k).value,"raw kit alias "+k);
      assert.deepEqual(f.D[k],original);
    }
    d.lost(true);
    const mesh=arm();
    const tex=d.slim.get(slots.aT),read=tex.read;
    let uvReads=0;
    tex.read=()=>{uvReads++;return read();};
    assert(K.geometry(f,"sort-gen",0)?.index.count);
    assert.equal(uvReads,0,"a rigid part does not need the stretch coordinates");
    tex.read=read;
    assert.deepEqual(mesh.index.array,ref.index.array);
    for(const k in ref.attributes)assert.deepEqual(mesh.attributes[k].array,ref.attributes[k].array);
    assert(Object.values(keys).every(a=>d.slim.has(a)));
    d.lost(false);
    const room=K.family(bytes,{low:()=>true});
    assert.equal(Object.getOwnPropertyDescriptor(room.D,"P").value,room.geo.attributes.position.array);
  }
  // When a kit has already reached the GPU, its assembler still holds
  // the original CPU array. A disk backup alone cannot free it.
  {
    const a=attr(),h=d.staticSource(a);
    d.scan(a,true);d.scan(a,true);
    assert.equal(d.foldQ.filter(w=>w.deref()===a).length,1,"uploaded shared data must be folded once");
    assert(!d.pend.has(a),"no duplicate disk copy while queued");
    const task=d.next();
    assert.equal(h.raw,a.array,"decoder has not arrived yet");
    await task;
    const cold=d.slim.get(a);assert(cold?.packed);
    assert.equal(h.raw,null);
    assert(!cold.key);
    cold.ref={deref(){}};
    d.lost(true);
    const decodes=d.ST.unfold||0,first=h.read();
    assert.deepEqual(first,before);
    assert.equal(h.read()===first,true,"adjacent static reads must reuse the live view");
    assert.equal(d.ST.unfold,decodes+1);
    assert(cold.ref instanceof WeakRef,"the original must remain collectible");
    assert.equal(h.raw,null);
    assert.equal(d.slim.get(a),cold);
    d.lost(false);

    const stale=attr(),original=stale.array,b=d.staticSource(stale);
    stale.array=original.slice();
    d.scan(stale,true);assert.equal(d.pend.get(stale)?.v,stale.array);
    assert.equal(b.read(),original);
    const movable=attr();
    d.scan(movable,true);assert.equal(d.pend.get(movable)?.v,movable.array);
    const failed=attr(),source=d.staticSource(failed);
    d.scan(failed,true);d.interrupt();await d.next();
    assert.equal(source.read(),failed.array);
    d.scan(failed,true);assert.equal(d.pend.get(failed)?.v,failed.array,"worker failure falls back to disk");
    const basic=attr(),raw=d.staticSource(basic);
    d.support(false);d.scan(basic,true);d.support(true);
    assert.equal(d.pend.get(basic)?.v,basic.array);assert.equal(raw.read(),basic.array);
    const race=attr(),prev=d.staticSource(race);
    d.scan(race,true);
    const pending=d.next();race.version++;await pending;
    assert(!d.slim.has(race));assert.equal(prev.read(),race.array);
    assert.equal(d.foldQ.length,0);
  }
  d.offline();
  const privateRoad=attr();d.uploaded(privateRoad);offer(privateRoad,invalid);
  assert(!d.slim.has(privateRoad),"do not discard the only copy when storage is unavailable");
  assert(d.foldQ.some(w=>w.deref()===privateRoad));
  await d.next();
  const compressed=d.slim.get(privateRoad);
  assert(compressed?.packed,"save a lossless copy of an uploaded object");
  compressed.ref={deref:()=>undefined};d.lose();
  assert.deepEqual(privateRoad.array,before);
  console.log("PASS: compression and batch handoff keep a recoverable copy, including delayed writes");
})().catch(e=>{console.error(e);process.exitCode=1;});
