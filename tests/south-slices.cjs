// node tests/south-slices.cjs
// Count the actual positions emitted between yields. No wall-clock thresholds.
"use strict";
const assert=require("node:assert/strict");
(async()=>{
  const ids=["57","57-1","126","127","81","vet-center","137-2","906","150","936","83","125","201","105","941-1","80-1"];
  const w=await require("./_campus.cjs")({low:true,query:"gfx=low&zs="+ids.join(","),
    roadsSource:"window.Roads={ready:true,groundHeight:window.__g.hAt};"});
  const T=w.THREE,g=w.__g;
  Object.assign(w,{__isMobile:true,__rpg:{started:true},dispatchEvent(){},addEventListener(){},Event,CustomEvent});
  g.P.x=-219;g.P.z=-438;g.camera.position.set(-219,37,-438);
  for(const b of g.B)if(!b.mesh){b.mesh=new T.Mesh();g.scene.add(b.mesh);}
  w.WoodlandTrees.instances=()=>new T.Group();
  for(const f of ["facade-opening.js","sign-lettering.js","facade-instances.js","south-street-exteriors.js","campus-facades-60-149.js"])w._run(f);
  let current=0,peak=0,all=0;
  const factory=w.FacadeOpening.atlasBuilder;
  w.FacadeOpening.atlasBuilder=()=>{
    const make=factory();
    return mutable=>{
      const group=make(mutable),write=group.p.push;
      group.p.push=function(...v){current+=v.length;return write.apply(this,v);};
      return group;
    };
  };
  const garage=g.B.find(b=>b.dong==="80-1"),annex=g.B.find(b=>b.dong==="105");
  assert(garage&&annex);
  const oldGarage=garage.walkThrough,oldAnnex=annex.walkThrough;
  w.FacadeInstances.buildZone=(name,work)=>{
    let r;
    do{
      current=0;r=work.next();
      assert.equal(garage.walkThrough!==oldGarage,!!w.ZoneSouth.vetParkingFloor,"ramp and vehicle opening appear together");
      assert.equal(annex.walkThrough!==oldAnnex,!!w.ZoneSouth.geneticsSteps,"garden stairs and passage appear together");
      all+=current;peak=Math.max(peak,current);
    }while(!r.done);
  };
  w._run("zone-south.js");
  assert(w.ZoneSouth.ready);
  assert.equal(typeof w.ZoneSouth.vetParkingFloor,"function");
  assert.equal(typeof w.ZoneSouth.geneticsSteps,"function");
  const rows=g.B.filter(b=>b.mesh.userData.zoneSouth);
  assert.deepEqual(Array.from(rows,b=>b.mesh.userData.zoneSouth).sort(),ids.slice().sort());
  let vertices=0;
  for(const b of rows){
    const m=b.mesh.geometry;
    assert(m.index.count>1000&&Number.isFinite(m.boundingSphere.radius));
    vertices+=m.attributes.position.count;
  }
  assert(all>vertices*2.95);
  console.log("south elevations",rows.length,vertices,"largest pass",peak/3);
  assert(peak<=3*8192,"large exterior models should yield during assembly");
})().catch(e=>{console.error(e);process.exitCode=1;});
