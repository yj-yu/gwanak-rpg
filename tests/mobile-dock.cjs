// node tests/mobile-dock.cjs
// Count text and inline style mutations on the mobile controls, including a pending translation.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../polish.js"),"utf8");
const start=src.indexOf("const MQ=matchMedia"),end=src.indexOf("\nboot();",start);
assert(start>0&&end>start);
const compile=Function("window","document","matchMedia",src.slice(start,end)+"\nreturn dock;");
for(const lang of ["ko","en"]){
  let bottom=72,writes=0,txt=lang==="ko"?"English":"한국어";
  const small=lang==="ko"?"EN":"한",original=txt;
  const style=()=>new Proxy({visibility:"visible"},{
    set(o,k,v){writes++;o[k]=v;return true;}
  });
  const media={matches:true},hud={getClientRects:()=>[1],getBoundingClientRect:()=>({bottom})};
  const chip={style:style(),offsetHeight:25,getClientRects:()=>[1]};
  const lt={disabled:false,dataset:{},style:style(),get textContent(){return txt;},set textContent(v){writes++;txt=v;}};
  const doc={documentElement:{lang},getElementById:id=>({hud,"bal-chip":chip,langToggle:lt})[id]};
  const dock=compile({__rpg:{started:true}},doc,()=>media);
  dock();
  assert.equal(txt,small);assert.equal(lt.style.top,"109px");
  writes=0;
  for(let i=0;i<120;i++)dock();
  const unchanged=writes;
  bottom=115;dock();assert.equal(lt.style.top,"152px");
  chip.hidden=true;dock();assert.equal(lt.style.top,"121px");
  if(lang==="ko"){
    lt.disabled=true;lt.textContent="Loading English…";dock();
    const loading=txt;
    media.matches=false;dock();assert.equal(lt.style.right,"10px");
    console.log({lang,unchanged,loading,wide:txt});
    assert.equal(loading,"Loading English…","keep pending translation visible");
    assert.equal(txt,loading);lt.disabled=false;lt.textContent=original;
    media.matches=true;dock();
  }
  media.matches=false;dock();assert.equal(txt,original);assert.equal(lt.style.bottom,"10px");
  assert.equal(lt.style.visibility,"visible");assert.equal(chip.style.visibility,"visible");
  assert.equal(unchanged,0,"idle dock should not replace text or layout");
}
console.log("PASS: mobile dock, reward visibility, pending translation, resize");
