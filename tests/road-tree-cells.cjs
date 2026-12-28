// node tests/road-tree-cells.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=src.indexOf("if(TREES_.length&&qs.get("),b=src.indexOf("root.traverse(o=>{if(o.isMesh)boundRoadMaterial",a);
assert(a>0&&b>a);
const build=new Function("T","TREES_","chunks","document","CHUNK",`
  const qs=new URLSearchParams(""),API={},window={},root=new T.Group(),LOW=true;
  const WoodlandTrees={geometry:()=>new T.BoxGeometry(),material:()=>new T.MeshLambertMaterial()};
  const noop=()=>{},boundRoadMaterial=noop,setInterval=noop,setTimeout=noop;
  let updateStreetTreeCells;
  ${src.slice(a,b)}
  return {cn:API.streetTrees,tr:root.children[0],tint:API.streetTreeTint,update:updateStreetTreeCells};
`);
const spots=[{x:4,y:7,z:0},{x:137,y:17,z:0,cherry:true},{x:5,y:8,z:0},{x:-2,y:3,z:-1},{x:188,y:20,z:0}];
const west={visible:true},east={visible:true},chunks=new Map([["0,0",west],["1,0",east]]);
const doc={body:{dataset:{season:"spring"}}};
const {cn,tr,update,tint}=build(T,spots,chunks,doc,100);
const matrix=cn.instanceMatrix,rgb=cn.instanceColor;
const values=(a,i)=>Array.from(a.array.slice(i*a.itemSize,(i+1)*a.itemSize));
const expected=new Map(Array.from({length:spots.length},(_,i)=>[matrix.array[i*16+12],[values(matrix,i),values(rgb,i)]]));
assert.deepEqual([...expected.keys()],[4,5,137,188,-2]);
assert(expected.get(137)[1][0]>1.5);
const check=(xs,spring=true)=>{
  assert.equal(cn.count,xs.length);assert.equal(tr.count,cn.count);
  assert.equal(matrix,tr.instanceMatrix);assert.equal(matrix,cn.instanceMatrix);assert.equal(rgb,cn.instanceColor);
  xs.forEach((x,i)=>{
    const [m,c]=expected.get(x);
    assert.deepEqual(values(matrix,i),m);
    if(spring)assert.deepEqual(values(rgb,i),c);
  });
};
const sub=Float32Array.prototype.subarray;
let views=0;
try{
  Float32Array.prototype.subarray=function(i,j){
    if(j-i===3||j-i===16)views++;
    return sub.call(this,i,j);
  };
  west.visible=false;update();check([137,188,-2]);
  const v=matrix.version,r=rgb.version;
  update();assert.equal(matrix.version,v);assert.equal(rgb.version,r);
  doc.body.dataset.season="autumn";tint();check([137,188,-2],false);
  assert.notDeepEqual(values(rgb,0),expected.get(137)[1]);assert.equal(matrix.version,v);
  east.visible=false;update();check([-2],false);
  west.visible=true;update();check([4,5,-2],false);
  doc.body.dataset.season="winter";tint();assert(tr.visible);
  doc.body.dataset.season="spring";tint();assert(!tr.visible);
  east.visible=true;update();check([4,5,137,188,-2]);
}finally{Float32Array.prototype.subarray=sub;}
assert.equal(views,0,"temporary per-tree array views");
console.log("PASS street trees, visibility, seasonal colours, shared matrices and no per-tree views");
