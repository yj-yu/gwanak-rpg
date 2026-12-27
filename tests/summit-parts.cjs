// node tests/summit-parts.cjs
// Mount twice with the production Three build. Count our own temporary
// primitives, not allocations inside the renderer or machine-dependent time.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const real=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../mountain-summit.js"),"utf8");

function inspect(hAt){
  const counts={},THREE={...real,TextureLoader:class{load(){return new real.Texture();}}};
  let expanded=0,live=0;
  for(const k of ["SphereGeometry","CylinderGeometry","BoxGeometry"]){
    counts[k]=0;
    THREE[k]=class extends real[k]{
      constructor(...args){super(...args);counts[k]++;live++;}
      dispose(){live--;super.dispose();}
      toNonIndexed(){expanded++;return super.toNonIndexed();}
    };
  }
  const window={THREE},context={fillRect(){},strokeRect(){},fillText(){}};
  const document={createElement:()=>({getContext:()=>context})};
  new Function("window","document",src)(window,document);
  const world={hAt,scene:new real.Scene()};
  window.MountainSummit.mount(world);
  window.MountainSummit.mount(world);
  assert.equal(world.scene.children.length,1);
  const meshes={
    "radome-and-observation-deck":47952,"radar-granite-outcrop":2760,
    "tile-roof-hall-and-terrace":53247,"yeonjudae-jointed-granite":4074
  };
  for(const [name,count] of Object.entries(meshes)){
    const geo=world.scene.getObjectByName(name).geometry;
    assert(Number.isFinite(geo.boundingSphere.radius));
    const {position:p,normal,color,uv}=geo.attributes;
    for(const a of [p,normal,color,uv]){
      assert.equal(a.count,count,name);
      assert(a.array.every(Number.isFinite));
      assert.equal(a.array.byteLength,a.array.buffer.byteLength);
    }
    for(let i=0;i<count;i+=13){
      assert(Math.abs(uv.getX(i)-(p.getX(i)*.83+p.getZ(i)*.54)/2.8)<.00001);
      assert(Math.abs(uv.getY(i)-(p.getY(i)+p.getZ(i)*.17)/2.8)<.00001);
    }
  }
  assert.equal(live,0);assert.equal(expanded,0);
  assert(counts.CylinderGeometry<=20&&counts.BoxGeometry<=2&&counts.SphereGeometry<=3);
  console.log("PASS summit geometry",counts);
}
inspect(()=>590);
inspect((x,z)=>555+.2*x-.11*z);
