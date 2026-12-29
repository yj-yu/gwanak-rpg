// node tests/arts-pages.cjs
// Compare the real district writer, including sloped rails, tinted panes,
// window index offsets and per-building visibility ranges, on the same grade.
"use strict";
const assert=require("node:assert/strict"),campus=require("./_campus.cjs");

async function build(reference){
  const w=await campus({low:true,before:["building-geometry.js","mountain-terrain.js"],
    roadsSource:"window.Roads={ready:true,groundHeight:__g.hAt,surfaceH:__g.hAt,isRoad:()=>false}"});
  Object.assign(w,{__isMobile:true,__rpg:{started:true},dispatchEvent(){},Event,CustomEvent});
  for(const b of w.__g.B)if(!b.mesh)b.mesh=new w.THREE.Mesh();
  w.WoodlandTrees.instances=()=>new w.THREE.Group();
  for(const f of ["facade-opening.js","sign-lettering.js","facade-instances.js"])w._run(f);
  const F=w.FacadeOpening,I=w.FacadeInstances,seen=[],starts=[];
  const factory=F.atlasBuilder,create=I.create;
  F.atlasBuilder=(...opts)=>{
    const make=factory(...opts);
    return mutable=>{
      const a=reference?w.BuildingGeometry.acc():make(mutable);
      seen.push(a);return a;
    };
  };
  I.create=(...args)=>{
    const x=create(...args),record=x.record;
    x.record=function(b,a,...rest){starts.push(a.indices.length);return record.call(this,b,a,...rest);};
    return x;
  };
  let steps=0;
  I.buildZone=(name,work)=>{while(!work.next().done)assert(++steps<1000);};
  w._run("zone-arts.js");
  const z=w.ZoneArts;
  assert(z?.ready&&!z._terr,w._errs.join("\n"));
  assert.equal(z.stats.draws,5);
  assert(z.stats.tris>80000&&starts.length>8000);
  assert.equal(seen.length,z.stats.draws,"all district batches use the compact writer");
  if(!reference)for(const a of seen){
    assert(!a.u1,"no second UV set for these buildings");
    for(const k of ["p","n","u","indices"]){
      assert(!Array.isArray(a[k]),k);
      assert.equal(a[k].length,0,k+" retained after binding");
    }
    assert.equal(a.c.length,0);
  }
  const arrays={};
  for(const [key,{m,members}] of Object.entries(z.meshes)){
    const g=m.geometry;
    assert(!g.attributes.uv1);
    arrays[key]=members.map(({b,v0,v1})=>[b.i,v0,v1]);
    for(const [k,a] of Object.entries({...g.attributes,index:g.index})){
      arrays[key+"-"+k]=[a.array.constructor.name,a.itemSize,a.normalized,Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)];
    }
  }
  return {arrays,starts,stats:JSON.stringify(z.stats)};
}
(async()=>{
  const a=await build(false),b=await build(true);
  assert.equal(a.stats,b.stats);assert.deepEqual(a.starts,b.starts);
  assert.deepEqual(Object.keys(a.arrays),Object.keys(b.arrays));
  for(const k of Object.keys(a.arrays)){
    const x=a.arrays[k],y=b.arrays[k];
    if(Buffer.isBuffer(x[3])){
      assert.deepEqual(x.slice(0,3),y.slice(0,3),k);
      assert(x[3].equals(y[3]),k);
    }else assert.equal(JSON.stringify(x),JSON.stringify(y),k);
  }
  console.log("arts pages OK",a.starts.length,"window offsets and five identical meshes");
})().catch(e=>{console.error(e);process.exitCode=1;});
