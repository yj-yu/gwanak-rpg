// node tests/backup-tabs.cjs
// Browsers copy sessionStorage when a tab opens another tab. The child may
// throw away its own retired backup, never the running opener's geometry.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const script=src.slice(src.indexOf("function watchBackup("),src.indexOf("function keepA("));
const pages=new Set(),calls={cursor:0,ranges:0},past=Date.now()-2*864e5;
const sid=n=>Date.now()+"-"+n;
const seed=id=>{for(let i=0;i<4096;i++)pages.add(id+"/"+(i%2?"t":"")+i+"/0");};
const count=id=>Array.from(pages).filter(k=>k.startsWith(id+"/")).length;
const expired=past+"-701",older=sid(129),legacy=sid(211);
seed(expired);seed(older);seed(legacy);
const db={transaction:()=>({objectStore:()=>({
  delete(range){
    if(typeof range==="string"){pages.delete(range);return;}
    calls.ranges++;
    for(const key of pages)if(range.includes(key))pages.delete(key);
  },
  openKeyCursor(){
    const items=pages.values(),cursor={};
    function advance(){
      const key=items.next().value;calls.cursor++;
      cursor.result=key===undefined?null:{key,continue:()=>queueMicrotask(advance)};
      cursor.onsuccess();
    }
    queueMicrotask(advance);return cursor;
  }
})})};
async function start(id,storage,blocked=false){
  const listeners={};
  const sessionStorage={
    getItem(k){if(blocked)throw Error("private");return storage.get(k)??null;},
    setItem(k,v){if(blocked)throw Error("private");storage.set(k,v);},
    removeItem(k){if(blocked)throw Error("private");storage.delete(k);}
  };
  const window={indexedDB:{open:()=>db},addEventListener:(k,f)=>listeners[k]=f};
  const ranges={bound:(a,b,l,r)=>({includes:x=>(l?x>a:x>=a)&&(r?x<b:x<=b)})};
  const fn=new Function("SID","sessionStorage","window","addEventListener","indexedDB","IDBKeyRange",`
    const V={},navigator={},req=v=>Promise.resolve(v);
    ${script}
    return openV().then(()=>V.db);
  `);
  assert.equal(await fn(id,sessionStorage,window,window.addEventListener,window.indexedDB,ranges),db);
  await new Promise(ok=>setImmediate(ok));seed(id);
  return persisted=>listeners.pagehide?.({persisted});
}
(async()=>{
  const parent=new Map([["gwanak.geosid",legacy],["slot","42"]]),a=sid(5);
  const leave=await start(a,parent),child=new Map(parent);
  const b=sid(50),exit=await start(b,child);
  console.log("opener pages",count(a),"legacy",count(legacy),"requests",calls);
  assert.equal(count(a),4096,"the new window deleted the opener's backup");
  assert.equal(count(legacy),4096,"an older client may still hold this session");
  assert.equal(count(expired),0);assert.equal(count(older),4096);
  leave(true);
  await start(sid(11),parent);
  assert.equal(count(a),4096,"back-forward cache must keep its data");
  exit(false);
  await start(sid(55),child);
  assert.equal(count(b),0);assert.equal(count(a),4096);assert.equal(count(older),4096);
  await start(sid(72),parent,true);
  assert.equal(parent.get("slot"),"42");
  assert.equal(calls.cursor,0);
  assert(calls.ranges<=6);console.log("PASS backup ranges",calls.ranges);
})().catch(e=>{console.error(e);process.exitCode=1;});
