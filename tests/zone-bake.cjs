// node tests/zone-bake.cjs
// A shared shape must stay immutable even when the same list also owns a base.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const code=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const lib=code("assets.js"),zone=code("zone-assets.js");
const a=lib.indexOf("const T=THREE;"),b=lib.indexOf("\n",lib.indexOf("const cyl="));
const c=zone.indexOf("const M4=new T.Matrix4()"),d=zone.indexOf("const lw=",c);
assert(a>0&&b>a&&c>0&&d>c);
const {bake,finish,box,cyl,merge}=Function("THREE",`
  ${lib.slice(a,b)}
  ${zone.slice(c,d)}
  return {bake,finish:typeof mergeBaked==="function"?mergeBaked:merge,box,cyl,merge};
`)(T);
const proto=merge([box("#ece4a1",1,-.2,0,.9,1.3,2,.11,.28),cyl("#1873af",0,2,1,.2,3,.07)]);
const keys=["position","normal","color"];
const data=g=>keys.map(k=>g.attributes[k].array.slice());
const initial=data(proto);
let clones=0,disposed=0;
const copy=proto.clone.bind(proto);
proto.clone=()=>{clones++;return copy();};
proto.addEventListener("dispose",()=>disposed++);
for(let season=0;season<4;season++){
  const base=box("#77736e",67,23,1491,4,.23,4,0,1.2),list=[],reference=[];
  let retired=0;
  base.addEventListener("dispose",()=>retired++);
  for(let i=0;i<36;i++){
    const x=i*16-191,y=24+season*.2,z=1300-11*i,yaw=i===1?undefined:i*.151-.7;
    const s=[undefined,.75,1.2,1][i%4];
    if(i===season){list.push(base);reference.push(base.clone());}
    const m=new T.Matrix4().compose(new T.Vector3(x,y,z),
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw||0),
      new T.Vector3().setScalar(s||1));
    reference.push(copy().applyMatrix4(m));
    bake(list,proto,x,y,z,yaw,s);
  }
  const actual=finish(list),expected=merge(reference);
  assert.deepEqual(data(actual),data(expected),"unchanged vertices, normals and colours");
  assert.deepEqual(actual.boundingSphere,expected.boundingSphere);
  assert.deepEqual(data(proto),initial);
  assert.equal(retired,1);assert.equal(disposed,0);
  actual.dispose();expected.dispose();
}
assert.equal(clones,0,"no intermediate per-placement geometry");
console.log("PASS repeated props, seasonal reassembly, bounds and ownership");
