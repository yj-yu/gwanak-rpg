// node tests/zone-grid.cjs
// The optional inspector must see one stable, writable grid, even mid-pack.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
function setup(data,onYield){
  let n=0;
  const start=src.indexOf("let packed,inspected="),end=src.indexOf("API.season=()=>");
  const a=src.indexOf("API._dbg={ZONES"),b=src.indexOf("\n",a);
  assert(start>0&&end>start&&a>=end&&b>a&&src.indexOf("await parkGrid()",b)>b);
  const r=Function("RAS","yieldF",`
    const RW=RAS.length,RH=1,API={},ZONES=[],RX0=0,RZ0=0,root={},CELL={},acv={};
    const ok=(x,z)=>RAS[x+z*RW];
    ${src.slice(start,end)}
    ${src.slice(a,b)}
    return {dbg:API._dbg,pack:parkGrid,size:()=>RAS?.byteLength??packed.byteLength};
  `)(data,()=>{n++;onYield?.(n,r.dbg);});
  return {...r,steps:()=>n};
}
(async()=>{
  for(const byQuery of [false,true]){
    const w=950*2226;
    const grid=new Uint8Array(w);
    for(let i=1;i<w;i+=1313)grid.fill(i%64,i,i+52);
    grid.fill(255,127,382);grid.fill(32,500,756);
    grid.fill(14,131071,131073);grid[w-1]=98;
    const s=setup(grid);await s.pack();
    assert(s.size()<grid.byteLength/8,"do not retain the full placement grid");
    assert(s.steps()>=Math.ceil(w/131072));
    if(byQuery)assert.equal(s.dbg.ok(131072,0),14);
    assert.deepEqual(s.dbg.RAS,grid);
    const live=s.dbg.RAS;live[6]=47;
    assert.equal(s.dbg.ok(6,0),47);assert.equal(s.dbg.RAS,live);
  }
  const dense=Uint8Array.from({length:131073},(_,i)=>i%3);
  const d=setup(dense);await d.pack();assert.equal(d.dbg.RAS,dense);
  const raw=new Uint8Array(500000);
  const q=setup(raw,(i,dbg)=>{if(i===2)dbg.RAS[0]=33;});
  await q.pack();assert.equal(q.dbg.RAS,raw);assert.equal(q.dbg.ok(0,0),33);
  console.log("PASS placement grid runs, chunk boundaries, dense and early access");
})().catch(e=>{console.error(e);process.exitCode=1;});
