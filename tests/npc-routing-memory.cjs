// node tests/npc-routing-memory.cjs
// Count route cache slots without exposing the router's private data to the game.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const source = fs.readFileSync(require.resolve("../npc-routing.js"),"utf8");
const create = new Function(source.replace("return {route, prepare, warm, invalidate};",
  "return {route, prepare, warm, invalidate, inspect:()=>({trees,destinations,onward,weights})};")+
  "\nreturn createNpcRouter;")();
function pathGraph(n) {
  return Array.from({length:n}, (_,i) => [[(i+1)%n,1.3,true,1.1]]);
}
// The last node is both a predecessor and a departure point, never a sentinel.
for (const n of [32768,32769,65536,65537]) {
  const r=create(pathGraph(n));
  assert.deepEqual(r.route(n-2,0),[n-2,n-1,0]);
  assert.deepEqual(r.route(n-1,1),[n-1,0,1]);
  const {trees,destinations,onward,weights}=r.inspect();
  const parent=trees.get(n-1).parent;
  assert.equal(parent[n-1],n-1);
  assert.equal(parent[n-2],-1);
  assert.equal(parent.BYTES_PER_ELEMENT,n<=32768?2:4);
  assert.equal(destinations.BYTES_PER_ELEMENT,n<=65536?2:4);
  assert.equal(onward.BYTES_PER_ELEMENT,n<=32768?2:4);
  assert.equal(weights.BYTES_PER_ELEMENT,8);
  assert.equal(onward[n-2],-1); // A one-way edge has no paired reverse edge to skip.
}
// Enough arcs to need a wider continuation ID, even with only four nodes.
const graph=[[[1,1]],Array(32767).fill([3,1]),[[3,1],[0,1]],[[2,1]]];
const dense=create(graph);
assert.deepEqual(dense.route(3,0),[3,2,0]);
assert.equal(dense.inspect().onward.at(-1),32769);
assert.equal(dense.inspect().onward.BYTES_PER_ELEMENT,4);
assert.equal(dense.inspect().destinations.BYTES_PER_ELEMENT,2);
graph[1]=[[0,1]];
dense.invalidate();
assert.equal(dense.route(0,3),null);
assert.equal(dense.inspect().onward[0],-2);
assert.equal(dense.inspect().onward.BYTES_PER_ELEMENT,2);

// Warm more than a full cache, then check that all 24 departure trees still fit.
const n=11000, r=create(pathGraph(n));
for(let i=0;i<30;i++)assert.ok(r.prepare(i));
assert.ok(r.warm(Infinity));
const {trees,destinations,onward}=r.inspect();
assert.equal(trees.size,24);
const bytes=destinations.byteLength+onward.byteLength+
  [...trees.values()].reduce((n,t)=>n+t.parent.byteLength,0);
assert.equal(bytes,(24+2)*n*2);
assert.deepEqual(r.route(6,12),[6,7,8,9,10,11,12]);
console.log("PASS: 24 complete NPC trees, independent node/edge limits, signed sentinels, growth and reset",bytes,"bytes for indices");
