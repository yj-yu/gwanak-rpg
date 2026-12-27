// node tests/road-buffer-budget.cjs
// Render-independent check against the real campus road mesh builders.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const campus=require("./_campus.cjs");
const source=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const probe=source.replace("const vertexArrays=b=>",`
  const reads=new Map();
  const vertexArrays=b=>{reads.set(b,(reads.get(b)||0)+1);return columns(b);};
  const columns=b=>`).replace("API.stats={chains:",`
  window.probe={reads:[...reads.values()]};
  API.stats={chains:`);
(async()=>{
  const w=await campus({low:true,roadsSource:probe}),r=w.Roads;
  assert(r.ready&&!r.error);
  assert(r.stats.verts.asphalt>0&&r.stats.verts.sidewalk>0&&r.stats.verts.plain>0);
  const {reads}=w.probe;
  assert(reads.length>=7);
  // Each batch is fitted and trimmed once. Aprons and extra paint need one more pass.
  console.log("vertex lists",reads.reduce((n,v)=>n+v,0),"batches",reads.length);
  assert(Math.max(...reads)<=3,"per-vertex attribute lists");
  const kinds=new Set();
  r.root.traverse(m=>{
    if(!/^roads-(asphalt|sidewalk|plain)$/.test(m.name))return;
    const a=m.geometry.attributes,N=a.position.count,index=m.geometry.index.array;
    assert(N>0&&index.length>0&&index.length%3===0);
    for(const k of ["normal","uv","color"])assert.equal(a[k].count,N);
    for(let i=0;i<index.length;i++)assert(index[i]<N);
    kinds.add(m.name);
  });
  assert.equal(kinds.size,3);
  console.log("road buffer budget OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
