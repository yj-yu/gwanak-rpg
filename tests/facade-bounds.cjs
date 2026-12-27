// node tests/facade-bounds.cjs
// Static elevations have plain float positions and no morph targets.
// Compare both bounds to Three, and account for work between scheduler yields.
"use strict";
const T=require("../three.min.js"),assert=require("node:assert/strict"),fs=require("node:fs"),w={THREE:T};
new Function("window",fs.readFileSync(require.resolve("../facade-opening.js"),"utf8"))(w);
const {geometrySteps,atlasBuilder}=w.FacadeOpening;
function check(n,packed){
  const a=packed?atlasBuilder()():{p:[],n:[],u:[],c:[]};
  for(let i=0;i<n;i++){
    a.p.push(.125*i-700,Math.sin(i)*-11,Math.fround(Math.cos(i)*.73-20));
    a.n.push(0,1,0);a.u.push(0,1);a.c.push(.02,.8,1);
    if(packed){a.u1.push(.25,.1);a.indices.push(i);}
  }
  const work=geometrySteps([[a,0]],packed);
  let used=0,peak=0,reads=0,r;
  const old=T.Vector3.prototype.fromBufferAttribute;
  T.Vector3.prototype.fromBufferAttribute=function(attr,i){used++;return old.call(this,attr,i);};
  try{
    do{
      used=0;r=work.next();peak=Math.max(peak,used);reads+=used;
    }while(!r.done);
  }finally{T.Vector3.prototype.fromBufferAttribute=old;}
  const g=r.value,ref=new T.BufferGeometry().setAttribute("position",g.attributes.position);
  ref.computeBoundingBox();ref.computeBoundingSphere();
  assert.deepEqual(g.boundingBox,ref.boundingBox);
  assert.deepEqual(g.boundingSphere,ref.boundingSphere);
  assert(peak<=8192,"unsliced position reads "+peak);
  assert(reads<=2*n,"redundant bounds pass "+reads+" for "+n);
}
for(const n of [0,1,6,4096,4097,8192,8193,83073])for(const packed of [true,false])check(n,packed);
console.log("PASS sliced static elevation bounds match Three");
