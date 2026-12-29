// node tests/gate-parts.cjs
// Verify the original float32 positions, normals, colours and metre-based UVs without temporary meshes.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js");
const src=require("node:fs").readFileSync(require.resolve("../gate-plaza.js"),"utf8");
const i=src.indexOf("function Buf()"),j=src.indexOf("function decal(",i);assert(i>0&&j>i);
const {Buf,box,cyl,blob,addGeo,G_BOX,G_CYL6,G_SPH,boxUV}=Function("T",src.slice(i,j)+
  "return {Buf,box,cyl,blob,addGeo,G_BOX,G_CYL6,G_SPH,boxUV};")(T);
let watching=false,count=0,bytes=0;
for(const method of ["clone","toNonIndexed"]){
  const fn=T.BufferGeometry.prototype[method];
  T.BufferGeometry.prototype[method]=function(...args){
    const g=fn.apply(this,args);
    if(watching){count++;for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;}
    return g;
  };
}
const ref=Buf(),got=Buf();
function reference(source,scale,M,color,uvFn){
  const temp=source.clone();if(scale)temp.scale(...scale);
  const g=temp.index?temp.toNonIndexed():temp;
  if(!g.attributes.normal)g.computeVertexNormals();
  const {position:p,normal:n}=g.attributes;
  if(uvFn)for(let k=0;k<p.count;k++)ref.u.push(...uvFn(p.getX(k),p.getY(k),p.getZ(k),n.getX(k),n.getY(k),n.getZ(k)));
  g.applyMatrix4(M);
  ref.p.push(...p.array);ref.n.push(...n.array);
  if(color){const c=new T.Color(color);for(let k=0;k<p.count;k++)ref.c.push(c.r,c.g,c.b);}
}
const templates=[G_BOX,G_CYL6,G_SPH],points=templates.map(g=>g.attributes.position.array.slice());
for(let k=0;k<64;k++){
  const shade=k%2?"#4a4d51":"#dad7cc",x=-247+k*.43,y=18.14+Math.sin(k),z=-493.66+k*.8;
  const ax=k*.03,ay=-.115+k*.07,az=k*.02,h=.03+.12*k;
  const M=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(ax,ay,az)),new T.Vector3(1,1,1));
  const P=new T.Matrix4().makeTranslation(x,y,z);
  const uv=boxUV(.5);
  reference(G_BOX,[.31,h,.41],M,shade);
  reference(G_CYL6,[.32,h,.32],M,shade);
  reference(G_SPH,[.31,h,.41],P,shade);
  reference(G_BOX,null,M,null,uv);
  reference(G_CYL6,[.104,h,.067],M,shade,uv);
  watching=true;
  box(got,shade,x,y,z,.31,h,.41,ay,ax,az);
  cyl(got,shade,x,y,z,.16,h,G_CYL6,ax,az,ay);
  blob(got,shade,x,y,z,.31,h,.41,G_SPH);
  addGeo(got,G_BOX,M,null,uv);
  addGeo(got,G_CYL6,M,shade,uv,.104,h,.067);
  watching=false;
}
// A flat unindexed triangle without normals still gets a face normal.
const tri=new T.BufferGeometry();
tri.setAttribute("position",new T.Float32BufferAttribute([0,0,0,1,0,.17,0,.67,.5],3));
const m=new T.Matrix4().makeRotationX(.82);
reference(tri,null,m,null,boxUV(.4));addGeo(got,tri,m,null,boxUV(.4));
assert(!tri.attributes.normal);
// The chair colour calculation reads Y before the completed buffer is converted to float32.
for(const k of ["p","n"])for(let t=0;t<ref[k].length;t++)
  assert(Object.is(got[k][t],ref[k][t]),"pre-bake "+k+" "+t);
for(const k of ["p","n","u","c"]){
  const a=Float32Array.from(ref[k]),b=Float32Array.from(got[k]);
  assert.equal(b.length,a.length);
  for(let t=0;t<a.length;t++)assert(Object.is(b[t],a[t]),k+" "+t+" "+b[t]+" != "+a[t]);
}
templates.forEach((g,k)=>assert.deepEqual(g.attributes.position.array,points[k]));
console.log({corners:got.p.length/3,temporaryShapes:count,temporaryAttributes:bytes});
assert.equal(count,0,"use shared geometry directly");
