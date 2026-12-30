// node tests/bplus-memory.cjs [high]
// Real campus footprints and façade builders. Use a fixed slope, no rasterizer.
"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,'..'),T=require(root+"/three.min.js"),D=require(root+"/campus.json");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const timers=[],jobs=[],log=[];
const callbacks=[];
const brush=new Proxy({},{get:(o,k)=>o[k]||(()=>brush)});
const low=process.argv[2]!=="high";
const w={THREE:T,__isMobile:low,location:{search:low?"?gfx=low":"?gfx=high"},navigator:{userAgent:"node"},URLSearchParams,
  console:{log(){},warn(...a){log.push(String(a[0])+":"+a[1]);}},performance,
  setInterval(f){timers.push(f)},setTimeout(f){callbacks.push(f)},addEventListener(){},
  BuildQueue:{slices:(name,step,distance)=>jobs.push({name,step,distance})},
  document:{createElement:()=>({getContext:()=>brush})}};
w.window=w;vm.createContext(w);
function run(f,s=read(f)){vm.runInContext(s,w,{filename:f});}
for(const f of ["building-geometry.js","facade-instances.js","facade-opening.js","bld-plus.js"])run(f);
w.FacadeInstances.buildZone=(name,steps)=>{for(const _ of steps){}};
const hAt=(x,z)=>x*.01+z*.005+12;
const B=D.b.map((b,i)=>{
  const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);
  return {...b,i,dong:b.d,name:b.n,inCampus:b.in,bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],
    ground:hAt(...b.c),H:b.h,mesh:new T.Mesh()};
}).filter(b=>b.p.length>=3&&w.BldPlus.owns(b));
w.__g={scene:new T.Scene(),D,B,hAt,camera:{position:new T.Vector3()}};
callbacks.shift()();
const api=w.BldPlus;
console.log("buildings",B.length,api.stats.n,"cells",api.cells?.length,"slices",jobs.length,log.slice(0,2),api.stats.err?.slice(0,2));
assert(api.ready&&!log.length&&api.stats.n===B.length&&jobs.length>2);

const expected=api.cells.filter(c=>c.mem.reduce((n,r)=>n+r.ops.length,0)>=32).length;
const geometry=w.FacadeOpening.geometry;
let packed=0,small=0;
w.FacadeOpening.geometry=(groups,compact)=>{
  const A=groups[0][0],n=A.p.length/3,l=A.indices.length;
  const g=geometry(groups,compact);
  assert.equal(g.attributes.position.count,n);
  assert.equal(g.index.count,l);
  if(A.compactAtlas){
    assert(A.rgb);
    for(const k of ["p","n","c","u","u1","indices"])assert.equal(A[k].length,0,k);
    packed++;
  }else small++;
  return g;
};

const tick=()=>{for(const f of timers)f();};
const pos=c=>c.m.geometry.attributes.position;
const pick=r=>r.b.mesh.geometry.attributes.position.array;
const shared=c=>{
  assert(pos(c).array.buffer===c.orig.buffer,"idle cell holds two copies of its walls");
  if(c.detailOrig)assert(c.detailOrig.buffer===c.orig.buffer,"duplicate façade positions");
  for(const r of c.mem){
    assert(pick(r).buffer===c.orig.buffer,"detached pick mesh");
    assert.equal(pick(r).length,(r.a1-r.a0)*3);
    assert.equal(pick(r).byteOffset,c.orig.byteOffset+r.a0*12);
  }
};
for(const c of api.cells)shared(c);
const c=api.cells.find(c=>c.mem.filter(r=>r.ops.length>0).length>=2);
assert(c,"two detailed buildings in one batch");
const [a,b]=c.mem.filter(r=>r.ops.length>0);
const oldPick=pick(a).slice();
const job=jobs.find(j=>j.name.endsWith(" "+c.mem[0].b.i));assert(job);
const attr=(r,k="a")=>pos(c).array.subarray(r[k+"0"]*3,r[k+"1"]*3);
const hidden=r=>{for(let i=r.a0;i<r.a1;i++)assert.equal(pos(c).getY(i),-500);
  if(c.detailOrig)for(let i=r.d0;i<r.d1;i++)assert.equal(pos(c).getY(i),-500);
};
a.b.collapsed=true;tick();hidden(a);
assert.deepEqual(pick(a),oldPick);assert.deepEqual(attr(b),pick(b));
// Change damage while the join is in progress. A hidden neighbour must
// stay hidden and wall vertices copied earlier must be restored.
// Glass measurement can yield after the larger buffer is bound to the far mesh.
w.GlassFX={measure:function*(){yield;}};
const shell=pos(c);
// One step per building, then the detail mesh and the first attribute copy.
for(let k=0;k<c.mem.length+2;k++)assert(!job.step(0));
a.b.collapsed=false;b.b.mesh.visible=false;tick();
while(pos(c)===shell)assert(!job.step(0));
assert.equal(pos(c).getY(a.a0),-500);
const version=pos(c).version;
pos(c).clearUpdateRanges();
while(!job.step(0)){}
assert(pos(c).version>version);
assert(pos(c).updateRanges.some(({start,count})=>start<=3*a.a0&&start+count>=3*a.a1),
  "the renderer must upload the entire restored wall");
assert(c.detailOrig&&a.d1>a.d0&&b.d1>b.d0);
hidden(b);assert.deepEqual(attr(a),oldPick);assert.deepEqual(pick(a),oldPick);
b.b.mesh.visible=true;tick();shared(c);
const visible=pos(c).array.slice(),far=c.geo;
assert.deepEqual(attr(a),oldPick);assert.deepEqual(attr(b),pick(b));
assert(!visible.includes(-500));
for(let i=0;i<2;i++){
  a.b.collapsed=true;tick();hidden(a);
  const copy=pos(c).array;
  assert(copy.buffer!==c.orig.buffer);assert.deepEqual(pick(a),oldPick);
  b.b.mesh.visible=false;tick();hidden(a);hidden(b);assert(pos(c).array===copy);
  a.b.collapsed=false;tick();hidden(b);assert.deepEqual(attr(a),oldPick);
  b.b.mesh.visible=true;tick();shared(c);assert.deepEqual(pos(c).array,visible);
}
w.__g.camera.position.set(8000,200,8000);tick();
assert(c.m.geometry===far);shared(c);
w.__g.camera.position.set(a.b.c[0],20,a.b.c[1]);tick();
assert(c.m.geometry!==far);shared(c);assert.deepEqual(pos(c).array,visible);
console.log("PASS picking, streaming, independent damage and repair, near and far");
for(const j of jobs)if(j!==job)assert(j.step(Infinity));
assert(expected>0&&small>0,"test both large and small details");
assert.equal(packed,expected,"large details should not use growable number arrays");
assert.equal(small+packed,jobs.length);
console.log("PASS near details",packed,"packed,",small,"small");
