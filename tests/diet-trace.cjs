// node tests/diet-trace.cjs
// Ordinary restoration keeps the counters, without capturing a stack for
// each attribute. Memory diagnostics still report the first external caller.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const a=src.indexOf("const ST={canvas"),b=src.indexOf("\n",src.indexOf("const note=k=>",a));
assert(a>=0&&b>a);
for(const [query,detail] of [["",false],["gfx=low&diet=geo",false],["diettrace=0",false],
  ["diettrace=1",true],["dietlog",true]]){
  let stacks=0;
  class Sample {
    constructor(){stacks++;}
    get stack(){return [
      "Error",
      " at wakeA (http://localhost/mem-diet.js:360:14)",
      " at draw (http://localhost/three.min.js:1:20)",
      " at build (http://localhost/static-batch.js?v=af17:196:21)",
      " at next (http://localhost/index.html:100:10)"
    ].join("\n");}
  }
  const {ST,note}=Function("QS","Error",src.slice(a,b)+";return {ST,note};")(new URLSearchParams(query),Sample);
  for(let i=0;i<903;i++)note(i===902?"source":"vertex");
  note("canvas redraw");
  assert.equal(stacks,detail?904:0,"stack count "+query);
  const suffix=detail?" static-batch.js:196":"";
  assert.equal(ST.woke["vertex"+suffix],902);
  assert.equal(ST.woke["source"+suffix],1);
  assert.equal(ST.woke["canvas redraw"+suffix],1);
  assert.equal(Object.keys(ST.woke).length,3);
}
console.log("PASS wake totals without stack tracing, detailed diagnostics on demand");
