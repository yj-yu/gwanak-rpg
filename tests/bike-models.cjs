// node tests/bike-models.cjs
// Compare the fallback meshes in draw order, including transformed normals and colours.
"use strict";
const T=require("../three.min.js"),assert=require("node:assert/strict"),fs=require("node:fs");
function part(path,from,to){
  const s=fs.readFileSync(require.resolve(path),"utf8"),i=s.indexOf(from),j=s.indexOf(to,i);
  assert(i>0&&j>i);return s.slice(i,j);
}
const flatten=new Function("window",part("../bike-rack.js","function flatten(","function vehMesh(")+"return flatten;")({THREE:T});
const create=new Function("THREE",part("../movement.js","function buildVehicle(","function vehicleMesh(")+"return buildVehicle;")(T);
let before=0,after=0,vertices=0,expanded=0;
function check(group){
  const actual=flatten(group),attr=actual.attributes;
  const order=actual.index,count=order?order.count:attr.position.count;
  before+=count*36;
  after+=(order?.array.byteLength||0)+Object.values(attr).reduce((n,a)=>n+a.array.byteLength,0);
  expanded+=count;vertices+=attr.position.count;
  let k=0;
  const v=new T.Vector3(),n=new T.Matrix3();
  group.traverse(o=>{
    if(!o.isMesh||!o.geometry.attributes.position)return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
    n.getNormalMatrix(o.matrixWorld);
    for(let i=0;i<g.attributes.position.count;i++,k++){
      const j=order?order.getX(k):k;
      v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(o.matrixWorld);
      assert.deepEqual(Array.from(attr.position.array.subarray(j*3,j*3+3)),v.toArray().map(Math.fround));
      if(g.attributes.normal)v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(n).normalize();
      else v.set(0,1,0);
      assert.deepEqual(Array.from(attr.normal.array.subarray(j*3,j*3+3)),v.toArray().map(Math.fround));
      assert.deepEqual(Array.from(attr.color.array.subarray(j*3,j*3+3)),o.material.color.toArray().map(Math.fround));
    }
  });
  assert.equal(k,count);
  assert(Number.isFinite(actual.boundingSphere.radius));
}
for(const kind of ["share","ebike","cycle"])check(create(kind));
assert(after<before*.7,"fallback geometry remains expanded "+after+" / "+before);
console.log("PASS parked models, vertices",expanded,vertices,"buffer bytes",before,after);
const mixed=new T.Group();
mixed.rotation.set(.1,.3,.4);
const g=new T.BoxGeometry().toNonIndexed();g.deleteAttribute("normal");
mixed.add(new T.Mesh(g),new T.Mesh(new T.BoxGeometry()));
check(mixed);
const wide=new T.BufferGeometry();
wide.setAttribute("position",new T.BufferAttribute(new Float32Array(3*65538),3));
wide.setIndex([65535,65536,65537]);
const large=flatten(new T.Mesh(wide));
assert.equal(large.index.getX(2),65537);
