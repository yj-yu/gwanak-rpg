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
  ${end}`).replace("const reverseAttr=new Map();",`const reverseAttr=new Map();
  window.connectedEnds=0;
  window.surveyScratch=Object.entries({endAt,segs,chains,deg,WAYS,reverseAttr}).map(([name,v])=>[name,new WeakRef(v)]);`)
  .replace("if(deg.get(k)>=3)continue;", "if(deg.get(k)>=3){window.connectedEnds++;continue;}")
  .replace("for(const dc of decals)",`
  window.surveyScratch.push(["decals",new WeakRef(decals),decals.length]);
  for(const dc of decals)`);
(async()=>{
  const low=process.argv[2]!=="high",w=await require("./_campus.cjs")({low,mountSports:true,roadsSource});
  const {Roads:r,gradeScratch:refs}=w;
  assert(r.ready&&r.terrain&&!r.error);
  assert.equal(refs.length,9);
  assert.equal(w.surveyScratch.length,7);
  assert(w.surveyScratch.at(-1)[2]>0);
  const scratch=[...refs,...w.surveyScratch];
  const api=[r.chains().length,r.junctions().length,r.stats.decals];
  assert(api.every(n=>n>0));
  assert(w.connectedEnds>=api[1],"junctions must not receive dead-end caps");
  const sample=()=>[[182.1,-703.3],[28.3,1171.6],[23.8,1489.2],[86,630],[-172,-703]].map(([x,z])=>
    [r.vehH(x,z),r.groundHeight(x,z),r.surfaceH(x,z)]);
  const before=sample();
  assert(before.flat().every(Number.isFinite));
  const held=()=>scratch.filter(([,ref])=>{
    const v=ref.deref();return v&&(v.byteLength||v.size||v.length);
  }).map(([name])=>name);
  for(let i=0;i<12;i++){
    await new Promise(setImmediate);global.gc();
    if(!held().length)break;
  }
  assert.deepEqual(held(),[],"only completed road heights and live apron data may survive");
  assert.deepEqual(sample(),before);
  assert.deepEqual([r.chains().length,r.junctions().length,r.stats.decals],api);
  console.log("PASS",low?"low":"high","released road workspace",refs.slice(0,3).reduce((n,r)=>n+r[2],0),"bytes");
})().catch(e=>{console.error(e);process.exitCode=1;});
