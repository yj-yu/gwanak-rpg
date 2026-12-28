// node tests/landmark-samples.cjs
// Every split triangle needs its own three corners, but the corners shared
// by adjoining triangles need just one ground and road lookup per drape.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const s=fs.readFileSync(require.resolve("../landmarks.js"),"utf8");
const code=s.slice(s.indexOf("function drape("),s.indexOf("const WU={uT:"));
let ground=0,road=0,tex=0,shift=0;
const h=(x,z)=>shift+4+x*x/512-z/64,asphalt=(x,z)=>x<=3||z>13;
const drape=new Function("T","gH","RDQ",code+"return drape;")(T,
  (x,z)=>{ground++;return h(x,z);},(x,z)=>{road++;return asphalt(x,z);});
const points=[[-8,-8],[24,-8],[24,16],[4,16],[4,8],[-8,8]];
let calls=0,vertices=0;
function check(poly,lift,flatY){
  ground=road=tex=0;
  const g=drape(poly,{maxE:1.75,lift,flatY,uv:(x,z)=>{tex++;return [-z/4,x/8];}});
  const {position:p,normal:n,uv}=g.attributes;
  assert.equal(g.index,null);assert(p.count>1000&&p.count%3===0);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=flatY??(h(x,z)+(asphalt(x,z) ? .005 : lift));
    assert.equal(p.getY(i),Math.fround(y));
    const hx=flatY==null?h(x+1,z)-h(x-1,z):0,hz=flatY==null?h(x,z+1)-h(x,z-1):0;
    const l=Math.hypot(hx/2,1,hz/2);
    assert.equal(n.getX(i),Math.fround(flatY==null?-hx/2/l:0));
    assert.equal(n.getY(i),Math.fround(1/l));
    assert.equal(n.getZ(i),Math.fround(flatY==null?-hz/2/l:0));
    assert.equal(uv.getX(i),-z/4);assert.equal(uv.getY(i),x/8);
    if(i%3===0){
      const a=i+1,b=i+2;
      assert((p.getX(a)-x)*(p.getZ(b)-z)-(p.getZ(a)-z)*(p.getX(b)-x)<=0);
    }
  }
  console.log({corners:p.count,ground,road,tex});
  assert.equal(road,flatY==null?tex:0);
  assert.equal(ground,road*5);calls+=tex;vertices+=p.count;
  assert(tex*2<p.count,"shared corners were sampled again");
}
check(points,.09);
shift=2.75;
check([...points].reverse(),.2);
check(points,.7,0);
console.log("PASS",vertices,calls);
