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
