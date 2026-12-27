// node tests/rack-assembly.cjs
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const source=fs.readFileSync(require.resolve("../street-props.js"),"utf8");
for(const mobile of [true,false]){
  const w={THREE:T,__isMobile:mobile};
  new Function("window","location","navigator",source)(w,{search:""},{userAgent:""});
  const props=w.StreetProps,make=props.shapes.bike;
  let builds=0,freed=0;
  props.shapes.bike=()=>{
    builds++;const bike=make();
    bike.addEventListener("dispose",()=>freed++);return bike;
  };
  const model=props.rackBikes();
  const rack=props.shapes.rack(),parts=[rack];
  for(const [slot,flip,hex] of [[0,false,0x23272a],[2,true,0x35608f],[5,false,0xb9bcbb]]){
    const b=make(),c=new T.Color(hex),a=b.attributes;
    for(let j=0;j<a.color.count;j++)if(a.aSurf.getW(j)>.5)a.color.setXYZ(j,c.r,c.g,c.b);
    if(flip)b.rotateY(Math.PI);
    b.translate(-1.35+slot*.54+.06,0,flip?-.08:.08);
    parts.push(b);
  }
  for(const [name,attr] of Object.entries(model.attributes)){
    let at=0;
    for(const g of parts){
      const b=g.getAttribute(name);
      assert.equal(attr.normalized,b.normalized);assert.equal(attr.itemSize,b.itemSize);
      assert.deepEqual(attr.array.subarray(at,at+b.array.length),b.array,name);
      at+=b.array.length;
    }
    assert.equal(attr.array.length,at);
  }
  const expected=new T.Box3();for(const g of parts)expected.union(g.boundingBox);
  assert(expected.equals(model.boundingBox));
  assert(Number.isFinite(model.boundingSphere.radius)&&model.boundingSphere.radius>1.5);
  assert.equal(builds,1,"assemble one bike, not one per colour");
  assert.equal(freed,1);
  assert.equal(typeof props.rackBikes.steps,"function","yard can suspend the large model");
  const gen=props.rackBikes.steps();
  let step=gen.next(),turns=0;
  assert(!step.done&&builds===1,"yield after the rack before constructing the bicycle");
  while(!step.done){
    assert(++turns<32);
    // Other generators may run between parts and change the shared paint colour.
    props.shapes.bollard().dispose();
    step=gen.next();
  }
  assert(turns>=5,"separate rack, bicycle, three slot transforms and final bounds");
  assert.equal(builds,2);assert.equal(freed,2);
  for(const [name,a] of Object.entries(model.attributes))assert.deepEqual(a.array,step.value.attributes[name].array);
  assert(step.value.boundingBox.equals(model.boundingBox));
  assert(step.value.boundingSphere.equals(model.boundingSphere));
  for(const g of [...parts,model,step.value])g.dispose();
}
console.log("PASS one bicycle build per rack, identical vertices, normals, paint and bounds");
