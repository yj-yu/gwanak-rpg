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

// A scheduled walker can leave while the queue is still preparing another
// route. Count buffers across many evictions, including partial searches.
function audit(graph) {
  let allocated=0,tick=0;
  const make=Function("performance","Float64Array",source.replace("return {route, prepare, warm, invalidate};",
    "return {route, prepare, warm, invalidate, trees};")+"\nreturn createNpcRouter;");
  const router=make({now:()=>tick++},class extends Float64Array{
    constructor(size){super(size);if(size===graph.length)allocated++;}
  })(graph);
  return {...router,count:()=>allocated};
}
{
  const graph=pathGraph(1500);
  // Add a second arc type to distinguish edge weights from the distance buffer.
  graph[0].push([4,6]);
  const a=audit(graph);
  for(let i=0;i<48;i++)a.prepare(i);
  assert(a.warm(Infinity));
  assert.equal(a.count(),1,"one distance buffer for the entire warm queue");
  assert.equal(a.trees.size,24);
  const original=new Set([...a.trees.values()].map(t=>t.parent));
  assert.equal(original.size,24);
  for(let i=0;i<72;i++){
    const from=48+i;
    assert.deepEqual(a.route(from,from+2),[from,from+1,from+2]);
    const t=a.trees.get(from);
    assert(original.has(t.parent));
    assert.equal(t.parent[from-1],-1,"old predecessors must be cleared");
    assert.equal(t.search.distance[from-1],Infinity);
    assert.equal(t.search.distance[from],0);
  }
  assert.equal(a.count(),25,"keep only 24 live searches after warmup");
  const active=[...a.trees.values()];
  assert.equal(new Set(active.map(t=>t.search.distance)).size,24);
  assert.equal(new Set(active.map(t=>t.parent)).size,24);
  for(let i=96;i<120;i++)assert.equal(a.route(i,i+60).length,61);
  a.invalidate();
  assert.equal(a.trees.size,0);
  assert.deepEqual(a.route(8,10),[8,9,10]);
  assert.equal(a.count(),26);
}
// Finish the first job just as the idle budget expires. A synchronous route
// borrows the freed distance buffer before the next warm() call.
{
  const graph=pathGraph(250);graph[0].push([4,6]);
  const a=audit(graph);
  assert.deepEqual(a.route(100,102),[100,101,102]);
  a.prepare(0);a.prepare(50);
  assert.equal(a.warm(8),false);
  assert.equal(a.trees.get(0).search,null);
  assert(!a.trees.has(50));
  assert.deepEqual(a.route(120,121),[120,121]);
  assert.equal(a.count(),2);
  assert(a.warm(Infinity));
  assert.equal(a.count(),3);
  assert.equal(a.route(100,140).length,41);
  assert.equal(a.route(120,160).length,41);
}
console.log("PASS: cache eviction, interrupted warmup and independent live searches");
