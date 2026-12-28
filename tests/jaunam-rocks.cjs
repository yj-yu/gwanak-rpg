// node tests/jaunam-rocks.cjs
// Run the shipped assembly with the campus height map and Three.js.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
function check(phone){
  const D=JSON.parse(read("campus.json")),warnings=[],calls=[];
  const paint=new Proxy({},{get(_,k){
    if(k==="measureText")return ()=>({width:20});
    if(k==="createImageData")return (w,h)=>({data:new Uint8ClampedArray(w*h*4)});
    return ()=>paint;
  }});
  let boot,sweep;
  const w={document:{createElementNS:()=>({addEventListener(){},removeEventListener(){}}),body:{dataset:{}},createElement:()=>({style:{},getContext:()=>paint})},
    setTimeout(f){if(f.name==="boot")boot=f;if(f.name==="sweep")sweep=f;},setInterval(){},performance,URLSearchParams,
    navigator:{userAgent:phone?"Android Mobile":"node"},screen:{width:phone?390:1440,height:900},
    location:{search:phone?"?gfx=low":""},__isMobile:phone,D,
    console:{log(){},warn(m){if(String(m).includes("non-indexed"))warnings.push(String(m));},error:console.error}};
  w.self=w.window=w;vm.createContext(w);
  const run=f=>vm.runInContext(read(f),w,{filename:f});
  run("three.min.js");
  const T=w.THREE;
  const trees=[...read("index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([,s])=>s.includes("window.WoodlandTrees ="));
  vm.runInContext(trees[1],w);
  run("nature-kit.js");
  const Ico=T.IcosahedronGeometry;
  T.IcosahedronGeometry=class extends Ico{
    constructor(r,d){super(r,d);if(r===1)calls.push(d);}
  };
  run("jaunam.js");
  w.Roads={off:true};
  const scene=new T.Scene();
  w.__g={D,scene,camera:new T.PerspectiveCamera(),hAt:(x,z)=>w.Jaunam.triH(D,x,z),buildingAt:()=>null};
  boot();
  assert.ok(w.Jaunam.ready&&!w.Jaunam.error,w.Jaunam.error);
  const geo=scene.getObjectByName("jaunam").geometry;
  const count=geo.attributes.position.count;
  assert.ok(count>5000&&Number.isFinite(geo.boundingSphere.radius));
  for(const a of Object.values(geo.attributes)){
    assert.equal(a.count,count);
    assert.ok(a.array.every(Number.isFinite));
  }
  const sport=read("sports.js");
  const ball=new Function("T",sport.slice(sport.indexOf("const SOCGEO="),sport.indexOf("function loadBall("))+"return SOCGEO;")(T);
  assert.equal(ball.attributes.position.count,240);
  assert.equal(ball.attributes.color.count,240);
  // Late static trees are checked more than once as new areas load.
  const P=w.Jaunam.P,[x,z]=P.FC,root=new T.Group();
  scene.add(root);
  const unit=new T.BoxGeometry(1,3,1).translate(1.25,1.5,-.75);
  const n=2048,treesLate=new T.InstancedMesh(unit,new T.MeshBasicMaterial(),n);
  const skipped=new T.InstancedMesh(unit,treesLate.material,1);
  root.add(treesLate,skipped);
  root.rotation.y=Math.PI/6;root.position.set(x,222,z);
  const matrix=new T.Matrix4();
  const put=(i,u)=>treesLate.setMatrixAt(i,matrix.makeTranslation(u-1.25,0,.75));
  for(let i=0;i<n;i++)put(i,160+i*.02);
  put(1,0);put(2,0);put(n-1,0);
  skipped.setMatrixAt(0,matrix.makeTranslation(-1.25,0,.75));
  skipped.instanceMatrix.setUsage(T.DynamicDrawUsage);
  treesLate.count=n-1;
  treesLate.setMatrixAt(2,matrix.makeScale(32,1,32).setPosition(-40,0,24));
  treesLate.instanceMatrix.needsUpdate=true;
  let reads=0,transforms=0;
  const get=treesLate.getMatrixAt;
  treesLate.getMatrixAt=function(i,m){reads++;return get.call(this,i,m);};
  const transform=T.Box3.prototype.applyMatrix4;
  T.Box3.prototype.applyMatrix4=function(m){transforms++;return transform.call(this,m);};
  const size=(o,i)=>{o.getMatrixAt(i,matrix);return Math.abs(matrix.determinant());};
  sweep();
  assert.equal(size(treesLate,1),0,"new plant at the centre");
  assert.ok(size(treesLate,2)>0,"oversize object");
  assert.equal(size(skipped,0),1,"moving object");
  const first=transforms;
  reads=transforms=0;sweep();
  const unchanged=reads;
  put(3,0);treesLate.instanceMatrix.needsUpdate=true;sweep();
  assert.equal(size(treesLate,3),0,"changed instance");
  treesLate.count++;sweep();
  assert.equal(size(treesLate,n-1),0,"new part of same batch");
  put(4,160);treesLate.instanceMatrix.needsUpdate=true;sweep();
  assert.equal(size(treesLate,4),1);
  root.position.set(x,222,z+160);root.rotation.y=Math.PI/2;sweep();
  assert.equal(size(treesLate,4),0,"moving parent");
  const moved=new T.InstancedBufferAttribute(treesLate.instanceMatrix.array.slice(),16);
  const old=treesLate.instanceMatrix;
  treesLate.instanceMatrix=moved;
  moved.version=old.version;
  put(5,160);sweep();
  assert.equal(size(treesLate,5),0,"replacement attribute");
  // A cold static batch away from the temple must stay cold. Moved plants
  // still need the real setter and fresh bounds, even after a cached pass.
  const patch=new T.InstancedMesh(unit,treesLate.material,n);
  root.add(patch);
  const far=matrix.makeTranslation(1400,0,980);
  for(let i=0;i<n;i++)patch.setMatrixAt(i,far);
  const attr=patch.instanceMatrix,raw=attr.array;
  let wakes=0,borrows=0,copies=0;
  Object.defineProperty(attr,"array",{configurable:true,get(){wakes++;return raw;}});
  w.MemDiet={batchView(a){if(a!==attr)return a.array;borrows++;return raw;}};
  const clone=T.Matrix4.prototype.fromArray;
  T.Matrix4.prototype.fromArray=function(a,i){if(a===raw)copies++;return clone.call(this,a,i);};
  sweep();sweep();
  assert.equal(wakes,0,"opening a distant forest permanently woke its matrix");
  assert.equal(borrows,1,"one temporary read for a static forest");
  assert.equal(copies,0,"copied full matrices for distant trees");
  matrix.makeTranslation(160-1.25,0,.75).toArray(raw,16);
  attr.needsUpdate=true;
  sweep();
  assert.equal(size(patch,1),0,"new plant on the temple grounds");
  assert.equal(size(patch,n-1),1,"distant plant");
  assert.equal(borrows,2);
  T.Matrix4.prototype.fromArray=clone;
  T.Box3.prototype.applyMatrix4=transform;
  console.log("footprint transforms",first,"unchanged reads",unchanged);
  assert.ok(first<40,"far trees still require full box transforms");
  assert.equal(unchanged,0,"unchanged instance buffer read again");
  console.log(phone?"mobile":"desktop","rocks",calls.length,"vertices",count,"warnings",warnings.length);
  assert.equal(warnings.length,0,"redundant triangle expansion");
  assert.deepEqual(calls.sort(),[0,1,3],"one rock template per detail level");
}
check(true);check(false);
