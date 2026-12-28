// node tests/trail-buffers.cjs
// Trails replace the fitted normals or discard them. Road markings and
// callers requesting their own normals still use the complete streams.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
function part(first,last){
  const a=code.indexOf(first),b=code.indexOf(last,a);
  assert(a>0&&b>a);
  return code.slice(a,b);
}
const api=Function("T",`
  const API={},GP={widthSegments:2,heightSegments:2},X0=0,Z0=0,X1=2,Z1=2;
  const gm={children:[],getObjectByName(){}},PCELL=new Uint8Array(4).fill(1),PN=4;
  const practice=null,researchGarage=null,garage917=null,courts=null,stadium=null;
  const falls=null,pond=null,formerPool=null,sections=null,terrace=null;
  const visibleGround=(x,z)=>Math.max(0,.5-Math.abs(1-x)-Math.abs(1-z));
  ${part("function Bld(lane)","const UP=")}
  ${part("function* fitPavement(","// Road widths and corner radii")}
  ${part("function finish(steps)","function* addGroundMesh(")}
  return API;
`)(T);
function build(skip){
  let buffer;
  const g=api.fitTrailGeometry(function*(b){
    buffer=b;
    for(const [x,z] of [[.2,.3],[.2,1.7],[1.8,1.7],[1.8,.3]]){
      b.v(x,.02,z,.6,.8,0,x*.25,z,x-1,4,1);
      yield;
    }
    b.quad(0,1,2,3,[0,1,0]);
  },skip);
  assert(g.index.count>6,"ridge was not cut");
  assert(g.boundingSphere.radius>0);
  if(skip){
    assert(!buffer.n?.length,"temporary normals");
    assert(!g.hasAttribute("normal"),"unused upload");
  }else{
    assert.equal(buffer.n.length,buffer.p.length);
    assert.equal(g.attributes.normal.getY(0),Math.fround(.8));
  }
  g.computeVertexNormals();
  return g;
}
const a=build(),b=build(true),c=build(false);
for(const q of [b,c]){
  assert.deepEqual(q.index.array,a.index.array);
  assert.deepEqual(q.boundingSphere,a.boundingSphere);
  for(const k of ["position","normal","uv","color"])assert.deepEqual(q.attributes[k].array,a.attributes[k].array);
}
console.log("PASS transient trail normals, original streams, ridge and bounds",b.attributes.position.count);
