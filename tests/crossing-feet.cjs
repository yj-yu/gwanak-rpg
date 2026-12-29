// node tests/crossing-feet.cjs [high]
// Measure the final rendered sidewalk, including the slope beside each zebra.
// Run with --print after editing the map to regenerate the centimetre table.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
const start=src.indexOf("  /* ── 2. 횡단보도"),end=src.indexOf("  for(const [x,z] of R.libraryArrivalBollards",start);
assert(start>0&&end>start);
const run=Function("R","G","bollard",
  "const CW=R.crossings(),shut=()=>false,busy=()=>false,mark=()=>{},cnt=()=>{},sign=()=>{},surf=R.surfaceH;"+
  "return (function*(){"+src.slice(start,end)+"})();");
const key=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8);
async function measure(low){
  const before=["building-geometry.js","sports-pad.js","mountain-terrain.js","pond-terrain.js","parking-917.js","parking-220.js","engineering-falls.js","road-survey.js","survey-data.js","survey.js","road-east-details.js","road-engineering-details.js","road-wear.js"];
  const w=await require("./_campus.cjs")({low,mountSports:true,before}),R=w.Roads;
  assert(R.ready&&!R.error);
  const records=[],cells=new Map();
  function add(x,y,z){
    const p={x,y,z,ground:R.groundHeight(x,z),base:R.surfaceH(x,z),deck:-Infinity,signal:false};
    const k=key(x,z);
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(p);records.push(p);
  }
  for(const step of run(R,w.__g,add)){}
  R.root.traverse(mesh=>{
    const signal=mesh.name==="roads-signal";
    if(!mesh.isMesh||(!signal&&mesh.name!=="roads-sidewalk"))return;
    const a=mesh.geometry.attributes.position.array,ix=mesh.geometry.index.array;
    for(let t=0;t<ix.length;t+=3){
      const i=ix[t]*3,j=ix[t+1]*3,k=ix[t+2]*3,x0=a[i],z0=a[i+2];
      const xmin=Math.floor(Math.min(x0,a[j],a[k])/8),xmax=Math.floor(Math.max(x0,a[j],a[k])/8);
      const zmin=Math.floor(Math.min(z0,a[j+2],a[k+2])/8),zmax=Math.floor(Math.max(z0,a[j+2],a[k+2])/8);
      for(let x=xmin;x<=xmax;x++)for(let z=zmin;z<=zmax;z++){
        const points=cells.get(x*65536+z);if(!points)continue;
        const u=a[j]-x0,v=a[j+2]-z0,r=a[k]-x0,s=a[k+2]-z0,det=u*s-r*v;
        if(Math.abs(det)<1e-8)continue;
        for(const q of points){
          const dx=q.x-x0,dz=q.z-z0,du=(dx*s-dz*r)/det,dv=(dz*u-dx*v)/det;
          if(du<0||dv<0||du+dv>1)continue;
          if(signal)q.signal=true;
          else q.deck=Math.max(q.deck,a[i+1]+du*(a[j+1]-a[i+1])+dv*(a[k+1]-a[i+1]));
        }
      }
    }
  });
  assert(records.length>260);
  return records;
}
(async()=>{
  const print=process.argv.includes("--print"),low=!process.argv.includes("high");
  const list=await measure(low);
  const address=p=>Math.round(p.x*100)+","+Math.round(p.z*100);
  if(print){
    const other=new Map((await measure(!low)).map(p=>[address(p),p]));
    const rows=new Map();
    for(const p of list){
      const q=other.get(address(p));
      if(!q||[p,q].some(a=>a.signal||!Number.isFinite(a.deck)||a.base-a.deck<.02))continue;
      const h=Math.floor(100*Math.min(p.deck-p.ground,q.deck-q.ground));
      if(h<5||h>18)continue;
      if(!rows.has(h))rows.set(h,[h]);
      rows.get(h).push(+p.x.toFixed(2),+p.z.toFixed(2));
    }
    console.log(JSON.stringify([...rows.values()].sort((a,b)=>a[0]-b[0])));
    return;
  }
  let adjusted=0,floating=0,worst=0;
  for(const p of list){
    const d=p.y-p.deck;
    if(p.y!==p.base){
      adjusted++;
      assert(!p.signal&&Number.isFinite(d)&&d<=.003&&d>=-.04,"seat on ramp at "+address(p));
      assert(p.y<p.base&&p.y>p.ground,"keep footing above terrain");
    }
    if(!p.signal&&Number.isFinite(d)&&d>.035){floating++;worst=Math.max(worst,d);}
  }
  console.log({low,count:list.length,adjusted,floating,worst});
  assert.equal(floating,0,"keep posts on the physical ramp");
  assert(adjusted>180);
})().catch(e=>{console.error(e);process.exitCode=1;});
