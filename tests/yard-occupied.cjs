// node tests/yard-occupied.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const from=src.indexOf("const CELL=4"),to=src.indexOf("class Lines",from);
assert(from>0&&to>from);
const notices=[];
let distances=0;
const {mark,hit}=Function("window","hypot","const {floor,abs}=Math;"+src.slice(from,to)+";return {mark,hit};")(
  {Streetscape:{use(...q){notices.push(q)}}},(...q)=>{distances++;return Math.hypot(...q)});
mark(-.5,-.5,.25);
const first=hit(-.5,-.5,.25);
assert.deepEqual(first,[-.5,-.5,.25]);
for(let i=0;i<15;i++)mark(-.5,-.5,.25+i*.002);
assert.equal(hit(-.5,-.5,.25),first,"keep the first matching object even when the cell grows");
mark(-4,-4,.75);
assert.equal(hit(-3,-4,.25),null,"touching is not an overlap");
assert.deepEqual(hit(-3.000001,-4,.25),[-4,-4,.75]);
assert.equal(hit(-3.1,-3.1,.25),null,"keep the circular test inside the bounding square");
distances=0;
assert.equal(hit(-2,-2,.1),null);
assert.equal(distances,0,"do not measure far corners of adjacent cells");
const cell=x=>Math.floor(x/4);
function reference(x,z,r){
  const n=Math.ceil((r+3)/4);
  for(let i=cell(x)-n;i<=cell(x)+n;i++)for(let j=cell(z)-n;j<=cell(z)+n;j++){
    for(const q of notices)if(cell(q[0])===i&&cell(q[1])===j&&Math.hypot(q[0]-x,q[1]-z)<q[2]+r)return q;
  }
  return null;
}
for(let i=0;i<320;i++){
  const q=[(i*7%43)-18,(i*3%35)-18,(i%13+1)/5];
  mark(...q);
  assert.deepEqual(notices.at(-1),q);
  for(const v of [[q[0]-.23,q[1]+.52,.35],[q[1],q[0],i%5*.51]]){
    assert.deepEqual(hit(...v),reference(...v));
  }
}
assert.equal(notices.length,337,"one Streetscape call per mark");
console.log("Yard occupancy OK",notices.length,"marks, 640 mixed queries");
