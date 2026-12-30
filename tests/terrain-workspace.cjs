// node --expose-gc tests/terrain-workspace.cjs
// Keep the installed meshes live while collecting private construction buffers.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const T=require("../three.min.js");
const source=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const begin=source.indexOf("if(PCELL&&gm){const t2="),end=source.indexOf("let gStat={};",begin);
assert(begin>0&&end>begin);
const part=source.slice(begin,end);
// Stress a page that starts far from vertex zero and then reaches back
// across an unusually wide strip. The full 32-bit numbers must survive.
{
  const fn=part.slice(part.indexOf("  function appendQuad("),part.indexOf("  const underY="));
  const pages=Function("let vertices=100000,indices=0;const pageSize=4,pageLength=12,idx=[];"+
    fn+"appendQuad(99990,99994,99999,99993);vertices+=4;appendQuad(2,99997,100003,100001);"+
    "vertices+=4;appendQuad(99999,100005,100007,100006);return idx;")();
  assert.equal(pages.length,2);
  assert.deepEqual(Array.from(pages[0].data),[99990,99994,99999,99993,2,99997,100003,100001]);
  assert.equal(pages[0].base,0);
  assert.equal(pages[1].data.BYTES_PER_ELEMENT,2);
  assert.deepEqual(Array.from(pages[1].data.slice(0,4),v=>v+pages[1].base),[99999,100005,100007,100006]);
}
// A wider map must not wrap a column number at 65536. Keep the finer
// coordinates in the same evaluation order as a graded tile at the seam.
{
  const fn=part.slice(part.indexOf("  function axis("),part.indexOf("  function appendQuad("));
  const sample=Function("GNX","const GNZ=3,N=3,sections={sub:9},terrace={sub:24},"+
    "X0=-1124.7,Z0=-750.2,cwx=1.39,cwz=1.22,underY=(x,y,z)=>x+y+z,"+
    "pageSize=2,pos=[],includeY=()=>{};let vertices=0;"+fn+
    "appendPoint(axisX.bank+24*GNX-5,7,axisZ.section+9);return [axisX,axisZ,pos[0]];");
  for(const n of [12,2000]){
    const [x,z,p]=sample(n);
    assert.equal(p.xz.BYTES_PER_ELEMENT,n===12?2:4);
    const X=-1124.7+(n-1+19/24)*1.39*3,Z=-750.2+1.22*3;
    assert.equal(x.values[p.xz[0]],X);
    assert.equal(z.values[p.xz[1]],Z);
    assert.equal(p.height[0],X+7+Z);
  }
}
const watched=[];
let measured=0,stripSlots=0;
let normalReads=0,peakNormals=0,checked=0;
function watch(entries){
  if("beforePositions" in entries){
    const {beforePositions,points,axes}=entries;
    for(const a of axes)watched.push(["axis",new WeakRef(a.values)]);
    if(points>=60000){
      measured++;
      const size=v=>ArrayBuffer.isView(v)?v.byteLength:
        v&&typeof v==="object"?Object.values(v).reduce((n,a)=>n+size(a),0):0;
      const bytes=size(beforePositions)+size(axes);
      console.log("terrain temporary coordinates",bytes,"bytes for",points,"points");
      assert(bytes<=16*points,"repeated full xyz triples in terrain work pages");
    }
    return;
  }
  if("beforeIndex" in entries){
    checked++;
    const {pages,count}=entries;
    const bytes=pages.reduce((sum,page)=>sum+(page.data||page).byteLength,0);
    // Shared edges of regular cells fit on a compact page even if the final
    // terrain needs 32-bit vertex numbers. Include the unused tail of a page.
    if(count>=200000){
      console.log("terrain temporary indices",bytes,"bytes for",count,"indices");
      assert(bytes<=2*count,"temporary face pages still store full 32-bit triangles");
    }
    assert.equal(entries.beforeIndex.filter(Boolean).length,0,"double-precision pages still held when allocating the final index");
    return;
  }
  for(const [name,array] of Object.entries(entries)){
    if(!array||!array.length)continue;
    if(name==="VM")assert(array.length<=stripSlots,"whole-map vertex lookup: "+array.length+" slots for a strip of "+stripSlots);
    // Geometric detail must not turn into a flat, growable JS number array.
    if(name==="pos"||name==="idx"||name==="uvs"){
      if(Array.isArray(array))assert(array.length<=8192,"large temporary "+name+": "+array.length);
    }
    watched.push([name,new WeakRef(array)]);
  }
}
const tracked=part.replace("const pg=new T.BufferGeometry(),positions=",
  'watch({beforePositions:pos,points:vertices,axes:typeof axisX==="undefined"?[]:[axisX,axisZ]});const pg=new T.BufferGeometry(),positions=')
  .replace("pg.setIndex(","watch({beforeIndex:pos,pages:idx,count:indices});pg.setIndex(").replace("const nAt=(x,z,o)=>{","const nAt=(x,z,o)=>{readNormal();").replace("SMS.stats.meshVerts=","watch({VM,pos,idx,bnd,uvs:uvs===pg.attributes.uv.array?null:uvs});SMS.stats.meshVerts=");
const build=Function("T","G","gm","GP","SMS","API","PN","PNX","PH","PCELL","watch","readNormal","Int32Array",
  "return (function*(){\n"+
  "const X0=0,Z0=0,X1=GP.widthSegments,Z1=GP.heightSegments,clock=()=>0;\n"+
  "const researchGarage=null,garage917=null,practice=null,falls=null,pond=null,formerPool=null,stadium=null,courts=null,sections=API.sections,terrace=API.terrace;\n"+
  "let installTerrain;"+tracked+"\ninstallTerrain();})();");
function map(nx,nz,n,raised=false){
  const scene=new T.Scene(),geo=new T.PlaneGeometry(nx,nz,nx,nz),normal=geo.attributes.normal;
  geo.rotateX(-Math.PI/2);geo.translate(nx/2,0,nz/2);
  for(let i=0;i<normal.count;i++)normal.setXYZ(i,0,1,0);
  const gm=new T.Mesh(geo,new T.MeshBasicMaterial()),api={},stats={},cols=nx*n+1;
  scene.add(gm);
  const cells=new Uint8Array(nx*nz).fill(1),ph=new Float32Array(cols*(nz*n+1));
  if(raised){
    // Both sides of a tile boundary share the high and low points.
    ph[cols+32*n]=3;ph[cols*3+32*n]=-1;
  }
  stripSlots=cols*(n+1);
  const steps=build(T,{scene},gm,geo.parameters,{cwx:1/n,cwz:1/n,stats},api,n,cols,ph,cells,watch,()=>{normalReads++;},Int32Array);
  let ticks=0;
  function finishStep(){peakNormals=Math.max(peakNormals,normalReads);normalReads=0;}
  for(const _ of steps){ticks++;finishStep();}
  finishStep();
  assert.equal(stats.meshVerts,ph.length);
  // Every base cell has been covered in this fixture. Replace the finished
  // index, just as a complete GPU backup/restore would do. The click handlers
  // must retain only the attribute, never the original typed array.
  assert(geo.index.array.every(i=>i===0));
  watched.push(["base grid index",new WeakRef(geo.index.array)]);
  geo.index.array=geo.index.array.slice();
  assert.equal(api.terrain.geometry.index.count,nx*nz*n*n*6);
  assert.equal(api.terrain.geometry.index.array.BYTES_PER_ELEMENT,ph.length>65535?4:2);
  assert(ticks>=nz);
  const top=api.terrain,attr=top.geometry.attributes;
  let end=0;
  top.traverse(obj=>{
    const g=obj.geometry;
    assert.equal(g.attributes.position,attr.position);
    assert.equal(g.index,top.geometry.index);
    assert.equal(g.drawRange.start,end);
    let lo=Infinity,hi=-Infinity;
    for(let i=end;i<end+g.drawRange.count;i++){
      const y=attr.position.getY(g.index.getX(i));
      lo=Math.min(lo,y);hi=Math.max(hi,y);
    }
    assert.equal(g.boundingBox.min.y,lo-.01);assert.equal(g.boundingBox.max.y,hi+.01);
    end+=g.drawRange.count;
  });
  assert.equal(end,top.geometry.index.count);
  for(let i=0;i<ph.length;i+=31){
    const p=attr.position;
    if(!raised)assert.equal(p.getY(i),0);
    assert(Math.abs(attr.uv.getX(i)-p.getX(i)/nx)<1e-6);
    assert(Math.abs(attr.uv.getY(i)-(1-p.getZ(i)/nz))<1e-6);
    if(!raised)assert.equal(attr.normal.getY(i),1);
  }
  return {gm,top,nx,nz,n};
}
function mixed(){
  // One band of original ground between strips, plus 9- and 24-step patches.
  // Vary all four corner heights so stale local indices change the drawn plane.
  const nx=5,nz=4,n=3,cols=nx*n+1,geo=new T.PlaneGeometry(nx,nz,nx,nz),scene=new T.Scene();
  geo.rotateX(-Math.PI/2);geo.translate(nx/2,0,nz/2);
  const gm=new T.Mesh(geo,new T.MeshBasicMaterial()),ph=new Float32Array(cols*(nz*n+1));
  scene.add(gm);
  const cells=new Uint8Array(nx*nz).fill(1);cells.fill(0,nx,nx*2);
  const tiles=Array(cells.length).fill(null);
  const patch=(sub,base)=>Float32Array.from({length:(sub+1)**2},(_,i)=>base+(i%(sub+1)+Math.floor(i/(sub+1)))/sub*.25);
  // gradeCrossSections stores consecutive 10 x 10 samples in one page.
  const levels=new Float32Array(32*100);
  let offset=0;
  for(const i of [0,2,3,10,12,14,17]){
    levels.set(patch(9,i+2),offset);
    tiles[i]={changed:true,levels,offset};
    offset+=100;
  }
  const api={sections:{tiles,sub:9},terrace:{i0:1,i1:2,j0:2,j1:3,sub:24,cols:24,levels:patch(24,13)}};
  const made=[];
  class Tracked extends Int32Array{constructor(n){super(n);made.push(n);}}
  stripSlots=cols*(n+1);
  const steps=build(T,{scene},gm,geo.parameters,{cwx:1/n,cwz:1/n,stats:{}},api,n,cols,ph,cells,watch,()=>{},Tracked);
  for(const _ of steps){}
  assert(made.filter(n=>n>=100).length<=1,"per-cell vertex ids: "+made.join(","));
  for(let i=0;i<cells.length;i++){
    const ray=new T.Raycaster(new T.Vector3(i%nx+.29,31,Math.floor(i/nx)+.19),new T.Vector3(0,-1,0));
    const hits=ray.intersectObject(gm,false);
    assert.equal(hits.length,1,"missing or overlapping surface at cell "+i);
    const y=(tiles[i]||i===11)?i+2+.48*.25:0;
    assert(Math.abs(hits[0].point.y-y)<.0001,"wrong tile at "+i);
  }
}
function cast({gm,top,nx,nz,n}){
  for(const [cx,cz] of [[0,0],[nx-1,nz-1],[Math.floor(nx/2),Math.floor(nz/2)],[Math.min(32,nx-1),0]]){
    const ray=new T.Raycaster(new T.Vector3(cx+.24/n,5,cz+.13/n),new T.Vector3(0,-1,0));
    const face=(cx+cz*nx)*n*n*2;
    for(const obj of [gm,top]){
      const hits=ray.intersectObject(obj,false);
      assert.equal(hits.length,1);
      assert.equal(hits[0].object,obj);
      assert.equal(hits[0].faceIndex,face);
    }
  }
}
(async()=>{
  assert(global.gc,"run with node --expose-gc");
  const scenes=[map(3,4,2),map(19,57,4),map(87,87,3),map(65,34,3,true)];
  mixed();
  assert.equal(checked,scenes.length+1);
  assert(measured>0,"no large position pages checked");
  // A just-compiled function may keep a context alive for another turn.
  for(let i=0;i<20;i++){
    await new Promise(setImmediate);
    global.gc();
    if(watched.every(([,ref])=>!ref.deref()))break;
  }
  for(const s of scenes)cast(s);
  assert(watched.length>0);
  assert(peakNormals>0&&peakNormals<=1536,"uninterrupted edge normal samples: "+peakNormals);
  const live=watched.map(([name,ref])=>[name,ref.deref()?.length||0]).filter(([,n])=>n);
  assert.deepEqual(live,[],"installed terrain kept the construction workspace");
  console.log("PASS terrain workspace, 16/32-bit indices, normals, UV and face picking");
})().catch(e=>{console.error(e);process.exitCode=1;});
