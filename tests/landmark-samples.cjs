// node tests/landmark-samples.cjs
// Each split keeps three indices. A shared corner needs just one sample
// and one copy of its coordinates, normal and UV in the upload.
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
  const raw=drape(poly,{maxE:1.75,lift,flatY,uv:(x,z)=>{tex++;return [-z/4,x/8];}});
  assert(raw.index,"shared corners missing from the element buffer");
  assert.equal(raw.attributes.position.count,tex);
  // Integer corners and binary splits have exactly representable coordinates.
  // Count each midpoint once even when neighbors traverse it in reverse order.
  const corners=new Set();
  for(let j=0;j<tex;j++){
    const v=raw.attributes.position;
    corners.add(v.getX(j)+","+v.getZ(j));
  }
  assert.equal(tex,corners.size,"shared edge sampled from both sides");
  assert.equal(raw.index.array.BYTES_PER_ELEMENT,2);
  const {position:p,normal:n,uv}=raw.toNonIndexed().attributes;
  assert(p.count>1000&&p.count%3===0);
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
// Several distinct points in this narrow strip share a lookup key.
const strip=drape([[0,0],[1/4096,-1],[2+1/4096,-1],[2,0]],{maxE:.4});
const p=strip.attributes.position,distinct=new Set();
for(let i=0;i<p.count;i++)distinct.add(p.getX(i)+","+p.getZ(i));
assert.equal(distinct.size,61);
assert.equal(strip.index.count,288);
console.log("PASS",vertices,calls);
// A stone apron can be appended to an indexed lawn. Keep the start and
// winding of each triangle, also when the combined vertex ids exceed 16 bits.
const merge=new Function("T",s.slice(s.indexOf("function merge("),s.indexOf("const xf="))+"return merge;")(T);
for(const n of [2,181]){
  const tile=new T.PlaneGeometry(2,2,n,n),edge=new T.PlaneGeometry(1,2).toNonIndexed();
  const joined=merge([tile,edge,tile.clone()],true),a=tile.attributes.position.count;
  assert.equal(joined.index.array.BYTES_PER_ELEMENT,n===2?2:4);
  assert.equal(joined.attributes.position.count,a*2+6);
  assert.equal(joined.index.count,tile.index.count*2+6);
  for(let i=0;i<6;i++)assert.equal(joined.index.getX(tile.index.count+i),a+i);
  for(let i=0;i<tile.index.count;i++){
    assert.equal(joined.index.getX(i),tile.index.getX(i));
    assert.equal(joined.index.getX(tile.index.count+6+i),tile.index.getX(i)+a+6);
  }
}

// The shallow triangles exposed above the pond bed are at the beginning of
// the bank. Compare the actual contact points separately from its outer rim.
let rim;
const box=require("./landmark-water-init.cjs")(false,b=>{b.Jahayeon={setBank(v){rim=v;}};});
const lake=box.__g.scene.getObjectByName("lm-jaha-water").geometry;
const bank=box.__g.scene.getObjectByName("lm-jaha-bank").geometry.attributes.position;
const {position,uv}=lake.toNonIndexed().attributes;
let offset=0;
for(let i=0;i<uv.count;i+=3){
  if(Math.min(uv.getX(i),uv.getX(i+1),uv.getX(i+2))>.04)continue;
  for(let j=0;j<3;j++){
    assert.equal(bank.getX(offset),position.getX(i+j));
    assert.equal(bank.getZ(offset),position.getZ(i+j));
    offset++;
  }
}
assert(offset>0&&rim.length>0);
assert.equal(offset+rim.length/3,bank.count);
console.log("PASS mixed surfaces and pond bank",offset);
