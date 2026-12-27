// node --expose-gc tests/road-grade-workspace.cjs
// Keep the callable ground sampler and its seam data alive while collecting the segment bins.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=code.indexOf("function* gradeCrossSections(){"),b=code.indexOf("sections=yield* gradeCrossSections();",a);
assert(a>=0&&b>a);
const src=code.slice(a,b).replace("function gradeTile(i,j,cell){",
  "function gradeTile(i,j,cell){if(!seen)watch(bins,fineCells,marginCells,active);seen=true;");
const build=Function("watch","LOW",`
  const X0=0,Z0=0,X1=50,Z1=40,GP={widthSegments:5,heightSegments:4};
  const PCELL=new Uint8Array(20).fill(1);PCELL[1]=0;
  const baseGrade=(x,z)=>100+z*.25,mappedWidth=()=>4;
  const CH=[{S:[0,5,12,19,30,38].map(x=>({x,z:14,nx:0,nz:1,a:{h:2}}))}];
  const fineAprons=[{cx:48,cz:38,r:1,distance:()=>10,target:()=>20,shoulder:1}];
  const practice=null,terrace=null,aprons=[{cx:22,cz:14,r:2,distance:()=>4}];
  let seen=false;
  ${src}
  const g=gradeCrossSections();
  let part;do {part=g.next();} while(!part.done);
  return part.value;
`);
assert(global.gc,"use --expose-gc");
const refs=[];
function watch(...xs){for(const x of xs)refs.push(new WeakRef(x));}
const cases=[true,false].map(low=>build(watch,low));
const next=()=>new Promise(setImmediate);
(async()=>{
  assert.equal(refs.length,8);
  for(let i=0;i<20;i++){
    await next();global.gc();
    if(refs.every(x=>!x.deref()))break;
  }
  assert.deepEqual(refs.map(x=>!!x.deref()),new Array(8).fill(false),"grade probes must not hold construction arrays");
  for(const g of cases){
    assert(g.overlaps(24,14,25,16));assert(!g.overlaps(12,2,16,5));
    assert.equal(g.heightAt(13,3),undefined);
    assert(Math.abs(g.heightAt(25,16)-103.476)<.04);
    assert(!g.tiles.some(t=>t&&!t.changed&&t.levels),"untouched ground keeps no level array");
    assert(g.sharedVertex(g.sub*2,g.sub*1).boundary);
    const flat=g.sharedVertex(g.sub*2+1,g.sub+1);
    assert(!flat.boundary&&flat.n===1&&Number.isFinite(flat.levels[0][flat.indices[0]]));
  }
  console.log("PASS grade bins released, low and high terrain samples and seams retained");
})().catch(e=>{console.error(e);process.exitCode=1;});
