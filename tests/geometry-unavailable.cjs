// node tests/geometry-unavailable.cjs
// Do not keep lost work in the loading count if the browser cannot fold it.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);}
function launch(){
  return new Function(`
    let time=0,round=1,arrB=0,loads=0,reads=0,script;
    const API={},window={CompressionStream},T={StaticDrawUsage:35044},fast=false,LEAN=true,TIGHT=true;
    const ST={},QS=new URLSearchParams(),recs=[],packing=0,seenA=new WeakMap(),slim=new WeakMap(),pend=new WeakMap();
    const V={open:false},packOK=true,SMALL=4096,now=()=>time,uploaded=()=>null;
    const document={createElement:()=>({}),head:{appendChild:s=>{script=s;loads++;}}};
    const attrs=Array.from({length:256},()=>({version:0,array:new Float32Array(1024)}));
    ${part("const prefetch=","const QUIET=")}
    ${part("function keepA(","function letA(")}
    ${part("let folding=","API.adopt=")}
    return {attrs,window,
      scan(){for(const o of attrs)lookA(o,2000,false);time+=3000;round++;},
      uploaded(){for(const o of attrs)keepA(o,o.array);},
      pump:foldNext,error(){script?.onerror?.();},left:API.left,
      loads:()=>loads,block(){worker=false;}
    };
  `)();
}
const a=launch();
a.scan();a.scan();a.pump();a.error();a.scan();a.uploaded();a.pump();
console.log("waiting after unavailable decoder",a.left(),"requests",a.loads());
assert.equal(a.left(),0);assert.equal(a.loads(),1);
for(let i=0;i<10;i++){a.scan();a.uploaded();a.pump();}
assert.equal(a.loads(),1);assert.equal(a.left(),0);
assert(a.attrs.every(o=>o.array.length===1024));
a.window.pako={Inflate:class{}};
a.scan();a.uploaded();assert.equal(a.left(),a.attrs.length,"can use a later decoder");
for(const feature of ["compress","worker"]){
  const b=launch();b.window.pako=a.window.pako;
  if(feature==="compress")b.window.CompressionStream=undefined;else b.block();
  b.scan();b.scan();b.uploaded();assert.equal(b.left(),0);
  assert.equal(b.loads(),0);
}
console.log("PASS missing decoder, recovery, missing CompressionStream and disabled worker");
