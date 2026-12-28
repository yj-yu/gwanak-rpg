// node tests/crosswalk-posts.cjs
// Use the same oblique banks, kerb cells and entrances as the game. The
// small built-in meshes keep their source positions, before view culling.
"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm");
(async()=>{
  const w=await require("./_campus.cjs")({low:true}),g=w.__g,R=w.Roads;
  assert(R.ready&&w.CampusWalkways);
  g.camera=new w.THREE.PerspectiveCamera(61,1,.1,340);
  w.ASSETS={ready:true};w.CampusCars={*placeSteps(){}};
  const src=w._rd("streetscape.js"),end=src.indexOf("/* 기다리기:");
  assert(end>0);
  const layers=vm.runInContext(src.slice(0,end)+`
    const p=prepare(window.__g.D);p.step(Infinity);
    for(const _ of build(window.__g,p)){}
    return API.layers;
  })();`,w,{filename:"streetscape.js"});
  const posts=layers.bollard.items,library=R.libraryArrivalBollards;
  // The yellow hatched no-entry strip has its own surveyed row of posts.
  // This corner of the wider landing falls outside the vehicle raster.
  const x=75.792,z=433.583;
  assert(!R.isRoad(x,z),"do not widen the driving mask");
  assert(R.isParkingApron(x,z),"protect the rendered edge from lamp bases");
  assert(!R.isParkingApron(x+2,z+2),"keep the adjoining verge");
  assert.equal(library.length,5);
  for(const [x,z] of library)assert.equal(posts.filter(p=>p.x===x&&p.z===z).length,1);
  const kerb=posts.filter(p=>!library.some(([x,z])=>p.x===x&&p.z===z));
  assert(kerb.length>=280&&layers["sign-cross"].items.length>=190);
  const overlap=kerb.filter(({x,z})=>R.isCrosswalk(x,z)||R.isRoad(x,z)||!R.isSidewalk(x,z));
  assert.equal(overlap.length,0,JSON.stringify(overlap.slice(0,2).map(p=>[p.x,p.z])));
  for(const {x,z} of kerb)assert(!g.buildingAt(x,z,.2));
  console.log("PASS: clear landings,",kerb.length,"kerb posts,",library.length,"library posts,",layers["sign-cross"].items.length,"crossing signs");
})().catch(err=>{console.error(err);process.exitCode=1;});
