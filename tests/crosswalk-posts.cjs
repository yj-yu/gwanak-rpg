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
  // The five orange guides at the economics building share this kerb
  // with the steel posts. A sidewalk raster cell can include zebra paint.
  const match=w._rd("zone-match.js"),start=match.indexOf('yield* zone("ws223"'),stop=match.indexOf("});",match.indexOf("z.delin=",start));
  assert(start>=0&&stop>start);
  const guides=vm.runInContext(`(()=>{
    const G=window.__g,R=window.Roads,gH=G.hAt,Y=R.surfaceH;
    const USED=[],use=(...p)=>USED.push(p),out=[];
    const add=(kind,x,y,z)=>{if(kind==="delin")out.push({x,y,z});};
    function* zone(id,name,center,r,build){yield* build({});}
    function* place(){${match.slice(start,stop+3)}}
    for(const _ of place()){}
    return out;
  })()`,w,{filename:"zone-match.js"});
  assert.equal(guides.length,5,"keep the existing guides");
  const other=kerb.concat(layers.pole.items);
  for(const p of guides){
    assert.equal(p.y,R.surfaceH(p.x,p.z));
    for(let i=0;i<=12;i++){
      const a=i*Math.PI/6,r=i ? .09 : 0,x=p.x+r*Math.cos(a),z=p.z+r*Math.sin(a);
      const lane=R.roadAt(x,z);
      assert(!R.isCrosswalk(x,z),"blocked zebra at "+x+", "+z);
      assert(R.isSidewalk(x,z)&&!R.isRoad(x,z)&&!g.buildingAt(x,z,.15),"off kerb");
      assert(!lane||lane.dist>=lane.half,"inside the road edge");
      assert(Math.abs(p.y-R.surfaceH(x,z))<.04,"base on a height break");
    }
    for(const q of other)assert(Math.hypot(q.x-p.x,q.z-p.z)>=1.2,"by a sign or steel post");
    for(const q of guides)if(p!==q)assert(Math.hypot(q.x-p.x,q.z-p.z)>=1.6,"guides too close");
  }
  console.log("PASS: clear landings,",kerb.length,"kerb posts,",library.length,"library posts,",layers["sign-cross"].items.length,"crossing signs");
})().catch(err=>{console.error(err);process.exitCode=1;});
