// node tests/road-buffer-budget.cjs
// Render-independent check against the real campus road mesh builders.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const campus=require("./_campus.cjs");
const source=fs.readFileSync(require.resolve("../roads.js"),"utf8");
// Count work between scheduling opportunities, not elapsed time on this machine.
const probe="const roadSteps=window.roadSteps={height:0,max:0,all:0,bands:0,maxBands:0,pairs:0,precise:0,solved:0,maxSolved:0};\n"+source
  .replace("const upper=[],lower=[];", "const upper=[],lower=[];let checks301=0;")
  .replace("const rx=x-seg.a.x","checks301++;const rx=x-seg.a.x")
  .replace("terrace={sub,i0",`window.bank301={checks:checks301,full:(upper.length+lower.length)*levels.length,levels};
    terrace={sub,i0`)
  .replace("if(ex*ex+ez*ez>reach2)","roadSteps.pairs++;if(ex*ex+ez*ez>reach2)")
  .replace("const off=Math.hypot(ex,ez);","roadSteps.precise++;const off=Math.hypot(ex,ez);")
  .replace("function solve(c,amount){","function solve(c,amount){roadSteps.solved++;")
  .replace("addBand(A.x,","roadSteps.bands++;addBand(A.x,")
  .replace("function gH(x,z){","function gH(x,z){roadSteps.height++;")
  .replace("function gH0(x,z){","function gH0(x,z){roadSteps.height++;")
  .replace("part=work.next();",`part=work.next();
    roadSteps.maxBands=Math.max(roadSteps.maxBands,roadSteps.bands);
    roadSteps.bands=0;
    roadSteps.maxSolved=Math.max(roadSteps.maxSolved,roadSteps.solved);
    roadSteps.solved=0;
    roadSteps.all+=roadSteps.height;
    roadSteps.max=Math.max(roadSteps.max,roadSteps.height);
    roadSteps.height=0;`)
  .replace("function* start(G,clock){", "function* start(G,clock){let fullScan=0,checks=0;")
  .replace("this.p.push(x,y,z);",`
    if((this===ASP||this===BRICK||this===SWK)&&(nx!==0||ny!==1||nz!==0))
      throw new Error("varying normals on a flat road stream");
    this.p.push(x,y,z);`)
  .replace("const verts={asphalt:",`
    window.flat=[ASP,BRICK,SWK].map(b=>[b.p.length,b.n?.length||0]);
    window.paint=[MRK.p.length,MRK.u?.length||0];
    const verts={asphalt:`)
  .replace("const vertexArrays=b=>",`
  const reads=new Map();
  const vertexArrays=b=>{reads.set(b,(reads.get(b)||0)+1);return columns(b);};
  const columns=b=>`)
  .replace("let margin=3;","let margin=3;fullScan+=aprons.length;")
  .replace("margin=Math.min(margin,distance(x,z));","{checks++;margin=Math.min(margin,distance(x,z));}")
  .replace("API.stats={chains:",`
  const builders=[ASP,BRICK,SWK,MRK,CRB,EDGE,DEC,POLE,LR,LG];
  const retained=builders.flatMap(b=>[b.p,b.u,b.c,b.n,b.w,b.i]).reduce((s,a)=>s+(a?.length||0),0);
  window.probe={reads:[...reads.values()],retained,fullScan,checks};
  API.stats={chains:`);
(async()=>{
  const w=await campus({low:true,roadsSource:probe}),r=w.Roads;
  assert(r.ready&&!r.error);
  assert(r.stats.verts.asphalt>0&&r.stats.verts.sidewalk>0&&r.stats.verts.plain>0);
  const {reads,retained}=w.probe;
  assert(reads.length>=7);
  // Each batch is fitted and trimmed once. Aprons and extra paint need one more pass.
  console.log("vertex lists",reads.reduce((n,v)=>n+v,0),"batches",reads.length);
  assert(Math.max(...reads)<=3,"per-vertex attribute lists");
  assert.equal(retained,0,"private road arrays left after packing");
  for(const [positions,normals] of w.flat){
    assert(positions>0);
    assert.equal(normals,0,"duplicate upward normals");
  }
  assert(w.paint[0]>0);
  assert.equal(w.paint[1],0,"redundant paint UVs");
  assert(w.probe.checks>0&&w.probe.checks<w.probe.fullScan/4,"whole-campus apron scan");
  assert(w.roadSteps.all>100000&&w.roadSteps.max>0&&w.roadSteps.max<=24000,
    "height samples between yields: "+w.roadSteps.max);
  assert(w.roadSteps.maxBands>0&&w.roadSteps.maxBands<=24,"road segment batches");
  assert(w.roadSteps.precise>0&&w.roadSteps.precise<w.roadSteps.pairs/2,"distant cross slopes");
  assert(w.roadSteps.maxSolved>0&&w.roadSteps.maxSolved<=512,"cross slope iterations");
  const bank=w.bank301;
  assert(bank.checks>0&&bank.checks<bank.full/5,"301: full search over both road axes");
  assert(bank.levels.length>10000&&bank.levels.every(Number.isFinite),"301: missing terrain");
  console.log("301 segment checks",bank.checks,"of",bank.full);
  const kinds=new Set();
  r.root.traverse(m=>{
    if(!/^roads-(asphalt|sidewalk|plain)$/.test(m.name))return;
    const a=m.geometry.attributes,N=a.position.count,index=m.geometry.index.array;
    if(m.name==="roads-asphalt"||m.name==="roads-sidewalk"){
      for(let i=0;i<N;i++)assert(a.normal.getX(i)===0&&a.normal.getY(i)===1&&a.normal.getZ(i)===0);
    }
    assert(N>0&&index.length>0&&index.length%3===0);
    for(const k of ["normal","uv","color"])assert.equal(a[k].count,N);
    for(let i=0;i<index.length;i++)assert(index[i]<N);
    kinds.add(m.name);
  });
  assert.equal(kinds.size,3);
  console.log("road buffer budget OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
