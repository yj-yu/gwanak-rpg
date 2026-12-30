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
// The soil mesh already owns its position and UV arrays. A cut through the
// ridge must extend them with exactly the same interpolated samples as v().
const source=fs.readFileSync(require.resolve("../trail-surfaces.js"),"utf8");
const strip=source.slice(source.indexOf("function* build(owners)"),source.indexOf("    const surfaceMaterial="));
const make=Function("window","roads",strip.replace("const chunks = new Map();","const chunks = window.chunks;")+"}\nreturn build;");
const scene=new T.Scene(),D={bounds:[0,0,2,2],r:[{t:"path",p:[[.2,1],[1.8,1]]}]};
const host={THREE:T,__g:{D,scene},NatureKit:{trailSoilTexture:()=>null},
  CampusWalkways:{width:()=>.6,isDirtTrail:()=>true,pavedSurface:()=>null}};
let raw,expected;
const roads={groundHeight:()=>0,crossings:()=>[],*fitTrailGeometrySteps(fill,skip){
  assert(skip);
  expected=api.fitTrailGeometry(o=>{
    const {pos,uv,indices}=raw;
    assert.equal(pos.length%9,0);
    for(let k=0;k<pos.length/3;k++)
      o.v(pos[k*3],pos[k*3+1],pos[k*3+2],0,1,0,uv[k*2],uv[k*2+1],[-1,0,1][k%3],0,0);
    o.i=indices.slice();
  },true);
  return yield* api.fitTrailGeometrySteps(function*(o){
    yield* fill(o);
    assert(o.p===raw.pos&&o.u===raw.uv,"duplicated strip positions or UVs");
    assert(!raw.verge,"redundant edge stream");
    assert.equal(host.chunks.size,0,"completed strip retained by the build queue");
  },skip);
}};
class Samples extends Map{
  set(key,row){raw=row;return super.set(key,row)}
}
host.chunks=new Samples();
for(const step of make(host,roads)([])){}
const actual=scene.children[0].children[0].geometry;
assert(expected.index.count>12);
assert.deepEqual(actual.index.array,expected.index.array);
for(const k of ["position","uv"])assert.deepEqual(actual.attributes[k].array,expected.attributes[k].array);
assert.deepEqual(actual.boundingSphere,expected.boundingSphere);
const colors=expected.attributes.color;
assert.deepEqual(actual.attributes.verge.array,Int16Array.from({length:colors.count},(_,i)=>Math.round(colors.getX(i)*32767)));
expected.computeVertexNormals();
assert.deepEqual(actual.attributes.normal.array,Int8Array.from(expected.attributes.normal.array,x=>Math.round(x*127)));
console.log("PASS trail normals, strip transfer, ridge, edges and bounds",b.attributes.position.count);
