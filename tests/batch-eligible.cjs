// node tests/batch-eligible.cjs
// Test the first pass, before a static group is formed. Peeking at packed
// attributes must not read their backing arrays.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../static-batch.js"),"utf8");
const a=code.indexOf("const AR=a=>"),b=code.indexOf("const hooks=",a);
assert(a>=0&&b>a);
let lookups=0;
const MemDiet={peek(attr){lookups++;return attr.array;}};
const eligible=Function("T","window","MemDiet","base",code.slice(a,b)+"return eligible;")(T,{MemDiet},MemDiet,T.Mesh.prototype);
const geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial(),mesh=new T.Mesh(geo,mat);
function check(o,expected){
  lookups=0;
  assert.equal(eligible(o),expected);
  return lookups;
}
assert.equal(check(mesh,true),4,"one metadata lookup per attribute and index");
const hidden=mat.clone();hidden.visible=false;
assert.equal(check(new T.Mesh(geo,hidden),false),0);
const glass=mat.clone();glass.transparent=true;glass.depthWrite=false;
const trail=new T.Mesh(geo,glass);
assert.equal(check(trail,false),0);
trail.name="campus-unpaved-trails";
assert.equal(check(trail,true),4);
const group=new T.Mesh(geo,new Array(6).fill(hidden));
assert.equal(check(group,false),0);
group.material[0]=mat;check(group,true);
group.material[4]=glass;check(group,false);
const clone=geo.clone();
clone.attributes.position.setUsage(T.DynamicDrawUsage);
assert.equal(check(new T.Mesh(clone,mat),false),0);
clone.attributes.position.setUsage(T.StaticDrawUsage);
const attr=clone.attributes.normal,original=attr.array;
attr.array=original.subarray(1);
check(new T.Mesh(clone,mat),false);
attr.array=original;
clone.setIndex(null);
assert.equal(check(new T.Mesh(clone,mat),true),3);
clone.morphAttributes.position=[attr];
assert.equal(check(new T.Mesh(clone,mat),false),0);
const real=MemDiet.peek;
MemDiet.peek=a=>{lookups++;return a===attr?{length:original.length}:a.array;};
delete clone.morphAttributes.position;
Object.defineProperty(attr,"array",{get(){throw Error("packed normals woken");}});
assert.equal(check(new T.Mesh(clone,mat),true),3);
MemDiet.peek=real;
assert.equal(check(new T.InstancedMesh(geo,mat,3),false),0);
console.log("PASS batched material groups, visibility, trails, packed normals, dynamic and short arrays");
