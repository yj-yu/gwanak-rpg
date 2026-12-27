// node tests/mobile-memory-tier.cjs
// Several mobile browsers omit the memory hint, including Android WebViews.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const select=new Function("window","navigator",
  code.slice(code.indexOf("const LEAN="),code.indexOf("const now="))+
  code.slice(code.indexOf("const VAULT_LIMIT="),code.indexOf("function pageKey("))+
  "return [!!TIGHT,VAULT_LIMIT];");
const cases=[
  ["Android",undefined,true,true,0,true],
  ["Android",2,true,true,0,true],
  ["Android",4,true,true,0,true],
  ["Android",8,true,true,0,false],
  ["iPhone",undefined,true,true,0,true],
  ["Macintosh",undefined,true,true,0,true],
  ["Linux",undefined,false,false,0,false],
  ["Linux",undefined,true,false,0,false],
  ["Linux",4,true,false,0,true],
  ["Linux",8,true,false,1,true],
  ["Android",undefined,false,true,0,false],
  ["iPhone",undefined,false,true,0,false]
];
for(const [userAgent,deviceMemory,__lean,__isMobile,safe,tight] of cases){
  const result=select({__lean,__isMobile,BlackBox:{safe}},{userAgent,deviceMemory});
  assert.deepEqual(result,[tight,tight?524288:__isMobile?600000:2000000],userAgent+" "+deviceMemory);
}
console.log("PASS",cases.length,"mobile and desktop backup budgets");

// Run the same loading counter and delayed upload check on cold and drawn textures.
function caseFor(tight,storage,fast=true){
  return new Function("TIGHT","V","start",`
    const API={},ST={},t={source:{get data(){reads++;return {width:512,height:512};}},version:1,userData:{},magFilter:1};
    const rec={t:{deref:()=>t},at:1},recs=new Set([rec]);
    let reads=0,packs=0;
    const p={},alloc=new WeakMap(),T={LinearFilter:1},on=k=>k==="tex",LEAN=true,calm=20;
    const foldQ=[],folding=0,live=Boolean,now=()=>8000,still=()=>true;
    const R={properties:{get:()=>p},initTexture(){
      p.__webglTexture={};p.__version=1;alloc.set(p.__webglTexture,{f:0x8C43,w:512,h:512});
    }};
    const TexPack={packed:new WeakSet(),pack(){packs++;return Promise.resolve(0);}};
    const packBy=new WeakMap();
    ${code.slice(code.indexOf("let cursor="),code.indexOf("/* ───────── 정점 배열 놓기"))}
    packOK=true;fast=start;
    return {look:()=>look(rec),left:API.left,draw:()=>R.initTexture(t),
      state:()=>[reads,ST.early||0,packs,!!rec.done]};
  `)(tight,storage,fast);
}
for(const fast of [false,true]){
  for(const storage of [{db:null},{db:null,open:true},{db:{},readOnly:true}]){
    const q=caseFor(true,storage,fast);
    assert.equal(q.left(),0,"must not wait for an unseen texture");
    q.look();q.look();assert.deepEqual(q.state(),[0,0,0,false]);
    q.draw();assert.equal(q.left(),1);
    q.look();assert.deepEqual(q.state(),[0,0,1,false],"a visible texture can still be compressed");
  }
  for(const [tight,storage] of [[false,{db:null}],[true,{db:{}}]]){
    const q=caseFor(tight,storage,fast);
    assert.equal(q.left(),1);
    q.look();assert.equal(q.state()[1],1,"preload available");
  }
  const waiting={db:null,open:true},q=caseFor(true,waiting,fast);
  q.look();waiting.db={};q.look();assert.equal(q.state()[1],1,"vault opened late");
}
console.log("PASS cold textures, actual use, delayed storage and loading counts");
