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
  let boot;
  const w={document:{createElementNS:()=>({addEventListener(){},removeEventListener(){}}),body:{dataset:{}},createElement:()=>({style:{},getContext:()=>paint})},
    setTimeout(f){if(f.name==="boot")boot=f;},setInterval(){},performance,URLSearchParams,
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
  console.log(phone?"mobile":"desktop","rocks",calls.length,"vertices",count,"warnings",warnings.length);
  assert.equal(warnings.length,0,"redundant triangle expansion");
  assert.deepEqual(calls.sort(),[0,1,3],"one rock template per detail level");
}
check(true);check(false);
