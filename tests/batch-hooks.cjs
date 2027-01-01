// node --expose-gc tests/batch-hooks.cjs
// The scan assigns a hook ID before deciding if a group will be built.
// Exercise actual single-mesh wall repairs on the same sloped footprint.
"use strict";
const fs=require("node:fs"), assert=require("node:assert/strict"), T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
function fixture() {
  const wall=new T.Mesh(new T.BoxGeometry(6,3,4).translate(4,2,3));
  const b={mesh:wall,p:[[1,1],[7,1],[7,5],[1,5]],ground:.5,dong:"101"};
  const w={THREE:T,__isMobile:true,__g:{scene:new T.Scene(),hAt:(x,z)=>.012*x+.02*z,B:[b]}};
  const source=read("static-batch.js"), end=source.indexOf("(function go(n)");
  assert.ok(end>0);
  const original=T.Object3D.prototype.dispatchEvent;
  try {
    const observed=w.observed=[];
    w.record=id=>{observed.push(id);return id;};
    const scan=source.slice(0,end).replace("hookId(o.onBeforeRender)","window.record(hookId(o.onBeforeRender))");
    Function("window","location","setInterval",scan+
      "G=window.__g;window.test={scan,hookId};})();")(w,{search:""},()=>0);
  } finally {T.Object3D.prototype.dispatchEvent=original;}
  Function("window","location","setTimeout",read("plinth-fix.js"))(w,{search:""},()=>{});
  return w;
}
function replace(w,n) {
  const refs=[], ids=new Set(), {scan,hookId}=w.test;
  const defaultID=hookId(T.Mesh.prototype.onBeforeRender);
  assert.equal(defaultID,0);
  for(let i=0;i<n;i++) {
    const mesh=w.PlinthFix.mesh;
    assert(mesh && !w.PlinthFix.error);
    w.observed.length=0;
    for(let k=0;k<3;k++) for(const _ of scan()) {}
    assert.equal(w.StaticBatch.groups.length,0);
    const fn=mesh.onBeforeRender, pos=mesh.geometry.attributes.position;
    assert.equal(w.observed.length,2);
    const id=w.observed[0];
    assert.ok(id>0 && !ids.has(id));
    assert.equal(w.observed[1],id);
    ids.add(id);
    refs.push([new WeakRef(fn),new WeakRef(pos)]);
    w.PlinthFix.rebuild();
    assert.equal(mesh.parent,null);
  }
  return refs;
}
(async()=>{
  const w=fixture(), stable=()=>42, id=w.test.hookId(stable), refs=replace(w,24);
  const current=w.PlinthFix.mesh;
  const pos=current.geometry.attributes.position.array, before=pos.slice();
  w.__g.B[0].collapsed=true;current.onBeforeRender();
  assert.ok(pos.every(n=>n===0));
  if(global.gc) {
    for(let i=0;i<6;i++){await new Promise(r=>setImmediate(r));global.gc();}
    const count=k=>refs.filter(row=>row[k].deref()).length;
    console.log("retained wall callbacks and attributes",count(0),count(1));
    assert.deepEqual([count(0),count(1)],[0,0]);
  }
  assert.equal(w.test.hookId(stable),id);
  assert.notEqual(w.test.hookId(()=>42),id);
  w.__g.B[0].collapsed=false;current.onBeforeRender();
  assert.deepEqual(pos,before);
  console.log("PASS one live wall after 24 replacements, stable batch IDs",global.gc?"with GC":"without GC");
})().catch(e=>{console.error(e);process.exitCode=1;});
