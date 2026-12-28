// node tests/road-query.cjs
// Major-road checks and ordinary vehicle checks must use a single sample.
// A sidewalk overrides both even where a crossing also occupies the cell.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=source.indexOf("API.isRoad="),b=source.indexOf("API.trafficCalming=",a);
assert(a>0&&b>a);
let samples=0;
const r=Function("ras","const API={};"+source.slice(a,b)+"return API;")((x,z)=>{
  samples++;assert.equal(z,1.25);return x;
});
for(let mask=0;mask<256;mask++){
  const foot=!!(mask&4);
  assert.equal(r.isRoad(mask,1.25),!!(mask&1)&&!foot);
  assert.equal(r.isRoad(mask,1.25,false),!!(mask&1)&&!foot);
  assert.equal(r.isRoad(mask,1.25,true),!!(mask&2)&&!foot);
  assert.equal(r.isSidewalk(mask,1.25),foot);
  assert.equal(r.isCrosswalk(mask,1.25),!!(mask&8));
}
console.log("road samples",samples);
assert.equal(samples,5*256);
