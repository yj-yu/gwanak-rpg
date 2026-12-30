// node tests/nature-rocks.cjs
// Reuse the catalog rows while preserving the old filtered choice and tie order.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
const {catalog,choose}=Function(`
  const pick=(a,t)=>a[Math.min(a.length-1,Math.floor(t*a.length))];
  ${src.slice(src.indexOf("const ROCKS="),src.indexOf("const groups="))}
  return {catalog:ROCKS,choose:rockFor};
`)();
const sets={any:/^(rock-(?!moss)|land|stone|stream-c)/,forest:/^(rock|land|stone|stream-c)/,stream:/^(stream|stone|rock-(egg|moss)|land-[ac])/};
let total=0;
// 2.50 and 2.52 appear in that order. The 1.51 m case skips the latter.
const sizes=[0,.01,.12,.38,1.51,3.76,12];
for(const [,width] of catalog)for(const mult of [.6,1.5]){
  const boundary=width*mult;
  sizes.push(boundary-1e-12,boundary,boundary+1e-12);
}
for(const kind of [undefined,"any","forest","stream","other"]){
  const all=catalog.filter(([id])=>(sets[kind]||sets.any).test(id));
  for(const size of sizes){
    const matches=all.filter(([,width])=>size/width>.6&&size/width<1.5);
    if(!matches.length)matches.push(all.reduce((a,b)=>Math.abs(Math.log(size/a[1]))<Math.abs(Math.log(size/b[1]))?a:b));
    for(let k=0;k<=2*matches.length;k++){
      const t=k/(2*matches.length);
      const expected=matches[Math.min(matches.length-1,Math.floor(t*matches.length))];
      assert.equal(choose(size,kind,t),expected,`${kind} at ${size} with seed ${t}`);
      total++;
    }
  }
}
console.log("PASS",total,"unchanged rock choices, scale boundaries and catalog row reuse");
