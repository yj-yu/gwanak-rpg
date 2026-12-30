// node tests/run.js tests/backup-pressure.js
// Real IndexedDB. Only the browser's available space is controlled here.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const open=src.slice(src.indexOf("const req=r=>"),src.indexOf("function keepA("));
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const mode of ["retired","tight","unknown","abort","running","invalid"]){
      const p=await browser.newPage({viewport:{width:360,height:720},isMobile:true});
      try{
        await p.route("**/pressure.html",r=>r.fulfill({contentType:"text/html",body:"<!doctype html>"}));
        await p.goto(new URL("pressure.html",process.argv[2]).href);
        const result=await p.evaluate(async({open,mode})=>{
          const id=Date.now()+"-12",sibling=id+"3",marker="gwanak.geo.retired";
          const read=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
          const q=indexedDB.open("gwanak-geo",1);q.onupgradeneeded=()=>q.result.createObjectStore("g");
          const db=await read(q),store=db.transaction("g","readwrite").objectStore("g");
          store.put(1,sibling+"/t0");
          store.put(new Uint8Array(524288),id+"/t0/0");
          await read(store.put(new Uint8Array(524288),id+"/1"));
          if(mode!=="running")sessionStorage.setItem(marker,mode==="invalid"?"0":id);
          let checks=0,committed=false;
          const del=IDBObjectStore.prototype.delete;
          IDBObjectStore.prototype.delete=function(range){
            const req=del.call(this,range);
            if(mode==="abort")this.transaction.abort();
            this.transaction.addEventListener("complete",()=>{committed=true;});
            return req;
          };
          Object.defineProperty(navigator,"storage",{value:{async estimate(){
            checks++;
            if(mode==="unknown"&&checks>1)throw Error("unavailable");
            return {quota:mode==="tight"?59e7:6e8,usage:committed?0:1048576};
          }}});
          const v=await Function("SID","const V={};"+open+"return openV().then(()=>V);")(Date.now()+"-1");
          const count=await read(db.transaction("g").objectStore("g").count());
          const live=await read(db.transaction("g").objectStore("g").get(sibling+"/t0"));
          v.db?.close();db.close();
          return {ready:!!v.db,err:v.err,count,checks,live,committed};
        },{open,mode});
        const cleaned=["retired","tight","unknown"].includes(mode);
        console.log(mode,result);
        assert.equal(result.live,1);
        assert.equal(result.count,cleaned?1:3);
        assert.equal(result.checks,cleaned?2:1);
        assert.equal(result.ready,mode==="retired");
        if(!result.ready)assert.equal(result.err,"quota");
      }finally{await p.close();}
    }
    console.log("PASS retired backup space and protected tabs");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
