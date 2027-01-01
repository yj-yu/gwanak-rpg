// node --expose-gc tests/glass-lifetime.cjs
// Let the normal building scan find the glass material. A retired facade
// and its private texture should be collectable after the next scan.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const source=fs.readFileSync(require.resolve("../glass-fx.js"),"utf8");
function fixture() {
  let t=0;
  const renderer={extensions:{has:()=>false},properties:{get:()=>({})}};
  const g={scene:new T.Scene(),camera:new T.PerspectiveCamera(),B:[],renderer};
  const w={THREE:T,__isMobile:true,__g:g};
  Function("window","location","navigator","performance","setInterval",source)
    (w,{search:""},{userAgent:"Android",deviceMemory:2},{now:()=>t},()=>0);
  return {g,glass:w.GlassFX,scan(){t+=6000;w.GlassFX.tick();}};
}
function replace(h,n) {
  const refs=[];
  for(let i=0;i<n;i++) {
    const texture=new T.DataTexture(new Uint8Array(128*128*4),128,128);
    const mat=new T.MeshStandardMaterial({map:texture,roughnessMap:texture});
    const wall=new T.Mesh(new T.PlaneGeometry(3,5),mat);
    h.g.scene.add(wall);h.g.B.push({mesh:wall});
    h.scan();
    assert.equal(h.glass.patched,i+1);
    h.glass.patch(mat);
    assert.equal(h.glass.patched,i+1,"duplicate patch");
    assert.equal(h.glass.errors,0);
    assert.match(mat.customProgramCacheKey(),/glass/);
    if(i===n-1)break;
    refs.push([new WeakRef(mat),new WeakRef(texture)]);
    h.g.B.pop();wall.removeFromParent();
    wall.geometry.dispose();mat.dispose();texture.dispose();
  }
  return refs;
}
(async()=>{
  const h=fixture(), refs=replace(h,33);
  if(global.gc) {
    for(let i=0;i<6;i++){await new Promise(r=>setImmediate(r));global.gc();}
    const count=k=>refs.filter(row=>row[k].deref()).length;
    console.log("retained glass materials and maps",count(0),count(1));
    assert.deepEqual([count(0),count(1)],[0,0]);
  }
  const live=h.g.B[0].mesh;
  live.geometry.dispose();live.geometry=new T.PlaneGeometry(3,5);
  let seen=0;
  h.glass.measure=function*(g){assert.equal(g,live.geometry);seen++;};
  h.scan();
  assert.equal(h.glass.errors,0);
  assert.equal(h.glass.patched,33);
  assert.equal(seen,1,"existing material must still be recognised on a replacement mesh");
  console.log("PASS glass replacement and rescan",global.gc?"with GC":"without GC");
})().catch(e=>{console.error(e);process.exitCode=1;});
