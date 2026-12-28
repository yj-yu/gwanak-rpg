// node tests/dressing-ground.cjs
// A new patch already has the attributes the ground material uses. A later patch
// in the same cell still needs index rebasing and disposal of the previous mesh.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const GC="),b=src.indexOf("const RS=",a);
const c=src.indexOf("const pip="),d=src.indexOf("const gy=",c);
assert(a>0&&b>a&&c>0&&d>c);
const lists=[],kept=[],fitted=[];
class Tracker extends Map{
  set(key,cell){if(cell.q)lists.push(cell.q);return super.set(key,cell);}
}
const attr=[["position",3],["normal",3],["uv",2],["color",3]];
function tile(n,x=2){
  const g=new T.BufferGeometry();
  for(const [name,size] of attr){
    const data=new Float32Array(n*size);
    data.set([x,0,0,1,x+2,x+3]);
    g.setAttribute(name,new T.BufferAttribute(data,size));
  }
  g.setIndex(new T.BufferAttribute(new Uint16Array([0,1,2]),1));return g;
}
const R={*fitTrailGeometrySteps(fill,noNormals){
  assert.equal(noNormals,true,"discard up vectors before fitting");
  // A cell can emit hundreds of faces. Their orientation hint never changes.
  const up=new Set();
  let n=0;
  yield* fill({
    v(...args){assert(args.length===11&&args.every(Number.isFinite));return n++;},
    tri(i,j,k,u){
      assert([i,j,k].every(v=>Number.isInteger(v)&&v>=0&&v<n));
      up.add(u);
    }
  });
  assert.equal(up.size,1,"one up direction per tile");
  assert.deepEqual([...up][0],[0,1,0]);
  assert(n>0);
  kept.push(lists.filter(q=>!q.length).length);
  const g=tile(n,n/10);
  g.deleteAttribute("normal");
  g.computeBoundingSphere();
  g.computeBoundingSphere=()=>assert.fail("repeated bounds");
  fitted.push(g);return g;
}};
R.isRoad=R.isSidewalk=()=>false;
const {ground,mergeGround,decals}=Function("T","R","Map",`
  const Q={step:1,ground:150},G={buildingAt:()=>false},root=new T.Group(),window={},LOW=true;
  const mGround=new T.MeshBasicMaterial(),gy=()=>0,sy=()=>0,cnt=()=>{};
  ${src.slice(c,d)}
  ${src.slice(a,b)}
  return {ground,mergeGround,decals};
`)(T,R,Tracker);
const patch=x=>[5,[x,120,180,0,0,160,-180,0]];
for(const _ of ground([patch(100),patch(2170),patch(4270)])){}
assert.equal(decals.size,3);
const group=[...decals.values()];
for(const [i,s] of group.entries()){
  mergeGround(s);
  assert(s.m.geometry===fitted[i],"single geometry was copied");
  assert(s.m.geometry.boundingSphere.radius>0);
}
assert.deepEqual(kept,[1,2,3],"drop each temporary polygon list immediately after emission");
const s=group[0],mesh=s.m,before=mesh.geometry;
let disposed=0;
before.addEventListener("dispose",()=>disposed++);
for(const _ of ground([patch(150)])){}
const part=fitted[3],count=before.attributes.position.count;
mergeGround(s);
assert.equal(mesh,s.m);assert.equal(disposed,1);
const combined=mesh.geometry;
assert.notEqual(combined,before);assert.equal(s.g.length,1);
assert.deepEqual([...combined.index.array],[0,1,2,count,count+1,count+2]);
assert(combined.index.array instanceof Uint16Array);
for(const k of ["position","normal","aG","aUv"]){
  assert.deepEqual([...combined.attributes[k].array],[...before.attributes[k].array,...part.attributes[k].array]);
}
const big=tile(65535);
big.setAttribute("aUv",big.attributes.uv);big.setAttribute("aG",big.attributes.color);
s.g.unshift(big);
mergeGround(s);
assert(mesh.geometry.index.array instanceof Uint32Array);
assert.deepEqual([...mesh.geometry.index.array].slice(3),[...combined.index.array].map(i=>i+65535));
// Mix feathered tiles, a narrow corner and a clipped polygon in one cell.
for(const _ of ground([[1,patch(110)[1]],[6,[120,150,116,32,-34,127,-79,-5]],[3,patch(170)[1]]])){}
assert(lists.every(q=>!q.length));
console.log("PASS single cell, temporary polygons, later joins, 16/32 bit indices, disposal");
