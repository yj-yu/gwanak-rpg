// node tests/detail-release.cjs
// Cell tables are only needed up to the last direction sign. Keep the
// published spots and the sources they were built from intact.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../real-details.js"),"utf8");
function cut(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return src.slice(i,j);
}
const inputs={spots:{bench:[[20,21],[-3,-4]]}},saved=structuredClone(inputs);
const maps=[];
class Audit extends Map{constructor(){super();maps.push(this);}}
const stage=Function("Map","D","A","window",`
  return (function*(){
    ${cut("function siteIndex(){","function free(x,z,r=")}
    ${cut("const use=(x,z,r)=>USED.add","/* ───── 도형")}
    use(9,14,.5);mySpot("bench",9,14);
    yield {placed:USED.near(9,14,.1),existing:SPOTS.near(20,21,.1),
      path:nearestPath(2,0,6),spots:MYSPOTS};
    const CNT={},nDir=0;
    ${cut('CNT["파란 건물 안내판"]=nDir;', "// 3-2)")}
    return MYSPOTS;
  })();
`);
const steps=stage(Audit,{r:[{t:"path",p:[[0,0],[8,0]]}]},inputs,{});
steps.next();
const ready=steps.next().value;
assert.equal(ready.placed,true);assert.equal(ready.existing,true);
assert.deepEqual(ready.path,[0,0,2]);
assert.equal(maps.length,3);assert(maps.every(m=>m.size>0));
const result=steps.next();
assert(result.done);assert.equal(result.value,ready.spots);
assert.deepEqual(result.value.bench,[[9,14]]);assert.deepEqual(inputs,saved);
assert.deepEqual(maps.map(m=>m.size),[0,0,0],"placement grids retained after the last sign");
console.log("PASS placement grids emptied, published and source spots intact");
