// node tests/memory-ledger.cjs
// Delayed disposal of a previous device's resources must not subtract from
// the bytes in the recovered scene. No real storage or graphics context.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../black-box.js"),"utf8");
const from=src.indexOf("const mem="),to=src.indexOf("const cans=",from);
assert(from>0&&to>from);
const listeners={},me={};
class Context{
  getParameter(k){return this[k];}
  bufferData(){} texStorage2D(){} renderbufferStorage(){}
  deleteTexture(){} deleteBuffer(){} deleteRenderbuffer(){}
}
const hooks=src.split("\n").filter(l=>l.startsWith('addEventListener("webglcontext')).join("\n");
const mem=new Function("window","me","addEventListener","note",src.slice(from,to)+hooks+"\nreturn mem;")(
  {WebGL2RenderingContext:Context},me,(k,fn)=>listeners[k]=fn,()=>{});
const g=new Context();
function allocate(n){
  const tex=g[0x8069]={},buf=g[0x8894]={},rb=g[0x8CA7]={};
  g.texStorage2D(0x0de1,1,0x8058,n,n);
  g.bufferData(0x8892,4*n*n);
  g.renderbufferStorage(0x8d41,0x8058,n,n);
  return ()=>{g.deleteTexture(tex);g.deleteBuffer(buf);g.deleteRenderbuffer(rb);};
}
let old=allocate(512);
for(const n of [256,128]){
  for(const k of ["webglcontextlost","webglcontextrestored"])listeners[k]({target:{id:"c"}});
  const free=allocate(n),expected=n*n*4;
  old();old();
  assert.deepEqual(mem,{tex:expected,buf:expected,rb:expected});
  old=free;
}
old();assert.deepEqual(mem,{tex:0,buf:0,rb:0});
console.log("PASS: old releases leave current texture, buffer and renderbuffer counters intact");
