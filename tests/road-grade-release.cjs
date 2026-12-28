// node --expose-gc tests/road-grade-release.cjs [high]
// Build the actual map. Keep the parking aprons and road height queries live.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const end="let ncell=0;PH=SW;";
assert(src.includes(end));
assert(global.gc,"use --expose-gc");
const roadsSource=src.replace(end,`
  window.gradeScratch=Object.entries({SWT,WM,pavedCore,entrances,BG,JH,JR,junctionChange,
    control:new Uint8Array(1000)}).map(([name,v])=>[name,new WeakRef(v),v.byteLength||v.size]);
  ${end}`);
(async()=>{
  const low=process.argv[2]!=="high",w=await require("./_campus.cjs")({low,mountSports:true,roadsSource});
  const {Roads:r,gradeScratch:refs}=w;
  assert(r.ready&&r.terrain&&!r.error);
  assert.equal(refs.length,9);
  const sample=()=>[[182.1,-703.3],[28.3,1171.6],[23.8,1489.2],[86,630],[-172,-703]].map(([x,z])=>
    [r.vehH(x,z),r.groundHeight(x,z),r.surfaceH(x,z)]);
  const before=sample();
  assert(before.flat().every(Number.isFinite));
  const held=()=>Array.from(refs).filter(([,ref])=>{
    const v=ref.deref();return v&&(v.byteLength||v.size);
  }).map(([name])=>name);
  for(let i=0;i<12;i++){
    await new Promise(setImmediate);global.gc();
    if(!held().length)break;
  }
  assert.deepEqual(held(),[],"only completed road heights and live apron data may survive");
  assert.deepEqual(sample(),before);
  console.log("PASS",low?"low":"high","released road workspace",refs.slice(0,3).reduce((n,r)=>n+r[2],0),"bytes");
})().catch(e=>{console.error(e);process.exitCode=1;});
