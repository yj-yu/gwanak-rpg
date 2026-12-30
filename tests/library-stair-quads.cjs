// node tests/library-stair-quads.cjs
// The granite, plant beds and side paths share only vertices of the same face.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../lib-stairs.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);
  return src.slice(i,j);
}
const build=new Function("T",part("const batch=","const P3=")+
  part("const mkGeo=","// 화강석 텍스처")+
  "return {stone:ST,bed:batch(),quad,mkGeo};");
function verify(uv,n){
  const {stone,bed,quad,mkGeo}=build(T);
  const a=uv?stone:bed;
  const colors=[[1,.3,.2],[.4,.7,.8],[.25,.5,1],[.3,1,.2]];
  const coords=[[.5,.75],[1,2],[1.5,3],[2.25,4]];
  for(let i=0;i<n;i++){
    const points=[[i,4,0],[i+1,4,0],[i+1,4,1],[i,4,1]];
    quad(a,points,[0,i%2?1:-1,0],uv&&i%3?coords:null,i%4?colors:colors[0]);
  }
  const g=mkGeo(a,uv);
  assert.equal(g.attributes.position.count,4*n,"only one copy of each corner");
  assert.equal(g.index.count,6*n);
  assert.equal(g.index.array.constructor,4*n>65535?Uint32Array:Uint16Array);
  assert.equal(!!g.attributes.uv,uv);
  const read=(k,j)=>{const v=g.attributes[k];return Array.from(v.array.subarray(j*v.itemSize,(j+1)*v.itemSize));};
  for(const i of new Set([0,1,2,3,4,5,n-2,n-1])){
    const order=i%2?[0,2,1,0,3,2]:[0,1,2,0,2,3];
    for(let k=0;k<6;k++){
      const j=g.index.array[6*i+k],c=order[k];
      assert.deepEqual(read("position",j),[i+Number(c===1||c===2),4,Number(c>1)]);
      assert.deepEqual(read("normal",j),[0,i%2?1:-1,0]);
      assert.deepEqual(read("color",j),colors[i%4?c:0].map(Math.fround));
      if(uv)assert.deepEqual(read("uv",j),i%3?coords[c]:[0,0]);
    }
  }
  assert(Number.isFinite(g.boundingSphere.radius));
}
verify(true,9);verify(false,7);verify(true,16384);
console.log("PASS both windings, varied colours, granite UVs, untextured beds and 32-bit indices");
