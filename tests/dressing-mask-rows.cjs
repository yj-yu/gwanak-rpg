// node tests/dressing-mask-rows.cjs
// Large masks (e.g. pitches) cover many sparse cells. A later door or
// narrower segment in one cell must never leak into a neighbour.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const i=src.indexOf("const HC=24"),j=src.indexOf("function* masks()",i);
assert(i>=0&&j>i);
const {put,key}=Function(src.slice(i,j)+";return {put,key};")();
const H=new Map(),reference=new Map();
function add(a,b,c,d,v){
  put(H,a,b,c,d,v);
  for(let x=Math.floor(a/24);x<=Math.floor(c/24);x++)for(let z=Math.floor(b/24);z<=Math.floor(d/24);z++){
    const k=x*4096+z;
    if(!reference.has(k))reference.set(k,[]);
    reference.get(k).push(v);
  }
}
const pitch={t:"pitch"};
add(-96,-50,72,40,pitch);
assert.equal(H.size,40);
assert.equal(new Set(H.values()).size,1,"initial mask should share its read-only row");
const neighbour=H.get(key(-1,-1));
add(0,0,4,4,[2,2]);
assert.deepEqual(neighbour,[pitch]);
assert.notEqual(neighbour,H.get(key(0,0)));
for(let n=0;n<13;n++)add(-48,0,30-n,20+n,[[1,2],[3,4],n%3,!!(n%2),false,true]);
add(-130,-1,-95,55,{t:"parking"});
add(-128,-12,-128,-12,[0,1]);
assert.deepEqual([...H.keys()],[...reference.keys()]);
for(const [k,row] of H){
  const expected=reference.get(k);
  assert.equal(row.length,expected.length);
  for(let n=0;n<row.length;n++)assert.equal(row[n],expected[n],"retain original identity and order");
}
const next=new Map();
put(next,0,0,48,0,pitch);
assert.notEqual(next.get(0),H.get(key(-1,-1)),"no shared mutable state across rebuilds");
assert.deepEqual(next.get(0),[pitch]);
console.log("PASS dressing mask rows, negative edges, overlap, insertion order and rebuild");
