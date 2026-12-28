// node tests/prop-templates.cjs
// The six shared shapes stay immutable. Transforms, changed input from a
// custom prop, colors and successive people must each have their own data.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../assets.js"),"utf8");
const first=src.indexOf("const T=THREE;"),last=src.indexOf("const SKIN=",first);
assert(first>=0&&last>first);
const lib=Function("THREE",src.slice(first,last)+"return {part,BOX,CYL,CYL6,ICO,CONE,SPH};")(T);
for(const key of ["BOX","CYL","CYL6","ICO","CONE","SPH"]){
  const src=lib[key],ref=src.index?src.toNonIndexed():src.clone();
  const convert=src.toNonIndexed;
  let calls=0;
  src.toNonIndexed=function(){calls++;return convert.call(this);};
  for(let j=0;j<12;j++){
    const color=new T.Color(j/16,.5,.75);
    const offsets=[j,.125,-.75],rot=[-.23,.31,j*.15],scale=[1,.42,.75];
    const m=new T.Matrix4().compose(new T.Vector3(...offsets),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...scale));
    const actual=lib.part(src,color,...offsets,...rot,...scale),want=ref.clone().applyMatrix4(m);
    assert.equal(actual.index,null);
    assert.deepEqual(Object.keys(actual.attributes).sort(),["color","normal","position"]);
    for(const tag of ["position","normal"]){
      const a=actual.attributes[tag];
      assert.deepEqual(a.array,want.attributes[tag].array);
      a.array.fill(0);
    }
    const c=actual.attributes.color;
    assert.equal(c.count,want.attributes.position.count);
    for(let k=0;k<c.count;k++)assert(c.getX(k)===color.r&&c.getY(k)===color.g&&c.getZ(k)===color.b);
    actual.dispose();want.dispose();
  }
  assert(calls<=1,key+" expanded "+calls+" times");
  ref.dispose();
}
const prop=new T.BoxGeometry(1,2,3);
const firstPart=lib.part(prop,"red");
prop.translate(10,0,0);
const later=lib.part(prop,"blue");
assert.equal(later.attributes.position.getX(0)-firstPart.attributes.position.getX(0),10);
assert.equal(firstPart.attributes.color.getX(0),1);
assert.equal(later.attributes.color.getZ(0),1);
console.log("PASS shared shapes, independent buffers and mutable custom prop");
