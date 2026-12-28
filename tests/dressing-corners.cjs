// node tests/dressing-corners.cjs
// Transient corner and UV vectors are consumed synchronously. The next
// face or the next object must not change any values copied into a bag.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const SC="),b=src.indexOf("function addSolid",a);
assert(a>0&&b>a);
const {Bag,frame}=Function("T","const _c=new T.Color();"+src.slice(a,b)+"return {Bag,frame};")(T);
const positions=new Set(),textures=new Set(),emit=Bag.prototype.vertex;
Bag.prototype.vertex=function(v,uv,...args){
  positions.add(v);if(uv)textures.add(uv);return emit.call(this,v,uv,...args);
};
const f=frame(8,3,-9,0),m=new Bag();
m.box(f,2,1,-3,4,2,6,0x112233,3,4,{top:0xfefefe,topL:15,fit:2,bottom:true});
const corners=[[8,4,-15],[12,4,-15],[12,4,-9],[8,4,-9],[8,6,-15],[12,6,-15],[12,6,-9],[8,6,-9]];
const points=[3,2,6,7,1,0,4,5,2,1,5,6,0,3,7,4,7,6,5,4,0,1,2,3];
const expected=points.flatMap(i=>corners[i]);
assert.deepEqual(m.p,expected);
assert.deepEqual(m.d,[[2,1,3],[2,1,3],[3,1,3],[3,1,3],[1,1.5,15],[1,1.5,3]]
  .flatMap(([u,v,l])=>[0,0,l,u,0,l,u,v,l,0,v,l]));
const normals=m.pack().n;
assert.equal(normals[49],127);
assert.equal(normals[61],-127);
const original=m.pack();
for(let i=0;i<40;i++){
  const other=new Bag();
  other.box(frame(i,1.5,-60,i*23),.65,0,.47,1,.2,.4,0x111111);
  assert.equal(other.size,10);
  assert.deepEqual(other.d.slice(-3),[0,.4,-1]);
}
assert.deepEqual(m.pack(),original);
assert(positions.size<=8&&textures.size<=4,"temporary corner and UV arrays "+[positions.size,textures.size]);
positions.clear();
const post=frame(-4,2,7,.81);
const P=(i,r,y,n)=>{
  const x=.2+Math.cos(i/n*6.2832)*r,z=-.6+Math.sin(i/n*6.2832)*r;
  return [post.x+x*post.c-z*post.s,post.y+y,post.z+x*post.s+z*post.c];
};
for(const [n,r,cap] of [[8,.4,true],[9,.21,false],[6,0,0x882233]]){
  const postMesh=new Bag(),values=[];
  postMesh.cyl(post,.2,.1,-.6,.4,.9,0x223344,n,{r2:r,top:cap===true?undefined:cap});
  for(let i=0;i<n;i++){
    values.push(...P(i+1,.4,.1,n),...P(i,.4,.1,n),...P(i,r,1,n),...P(i+1,r,1,n));
    if(cap)values.push(...P(i+1,r,1,n),...P(i,r,1,n),...P(0,0,1,n));
  }
  assert.deepEqual(postMesh.p,values);
  assert.equal(postMesh.size,n*(cap?3:2));
  assert(postMesh.n.every(Number.isFinite));
}
assert(positions.size<=5,"temporary cylinder corners "+positions.size);
assert.deepEqual(m.pack(),original);
positions.clear();textures.clear();
const rail=new Bag();
rail.bar([1,2,3],[5,4,3],.5,1,0xaaccbb,7);
assert.deepEqual(rail.p,[
  1,2,3.25, 5,4,3.25, 5,5,3.25, 1,3,3.25,
  1,3,2.75, 5,5,2.75, 5,4,2.75, 1,2,2.75,
  1,3,3.25, 5,5,3.25, 5,5,2.75, 1,3,2.75
]);
assert.deepEqual(rail.d,Array(3).fill([0,0,7,4,0,7,4,1,7,0,1,7]).flat());
const firstRail=rail.pack();
for(let i=1;i<=20;i++)new Bag().bar([i,1,-2],[2*i,1,.3],.2,.34,0x220000);
assert.deepEqual(rail.pack(),firstRail);
assert(positions.size<=8&&textures.size<=4,"temporary bar corners "+[positions.size,textures.size]);
console.log("OK dressing boxes, cylinders and sloped rails, winding, UVs and reusable corners");
