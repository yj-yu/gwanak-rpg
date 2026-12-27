// node tests/road-furniture-ready.cjs
// Drive the actual boot timers beyond their old 25 to 40 second deadlines.
// Hold the heavy jobs in the normal queue. With no building groups the zone
// builder exits as soon as it has resolved its road and zone dependencies.
"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const THREE=require("../three.min.js"),D=require("../campus.json");
function exercise(file,mode){
  let now=0;
  const jobs=[],builds=[];
  const queue=name=>builds.push(name);
  const w={THREE,URLSearchParams,location:{search:"?server=off"},navigator:{userAgent:"test"},
    screen:{width:360,height:740},innerWidth:360,innerHeight:740,
    performance:{now:()=>now},console,setInterval(){},addEventListener(){},
    setTimeout(fn){if(fn.name==="boot")jobs.push(fn);},
    __g:{D,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),B:[],NODES:[],hAt:()=>0},
    ASSETS:{ready:true,_lib:{}},Landmarks:{ready:true},ZoneAssets:{ready:true},
    BuildQueue:{add:queue,slices:queue}};
  w.window=w;
  if(mode!=="absent")w.Roads={ready:mode==="ready",off:mode==="off",error:mode==="error"?"aborted":null};
  vm.runInNewContext(fs.readFileSync(require.resolve("../"+file+".js"),"utf8"),w,{filename:file+".js"});
  const count=()=>file==="zone-assets"?Number(w.ZoneAssets.ready):builds.length;
  const step=()=>{
    assert.equal(jobs.length,1,file+" "+mode+" boot timer count");
    jobs.shift()();
  };
  now=64000;
  if(mode==="delayed"){
    step();assert.equal(count(),0,file+" placed before the surface was ready");
    now+=1000;step();assert.equal(count(),0,file+" retried without the road");
    w.Roads.ready=true;
  }
  step();
  assert.equal(count(),1,file+" "+mode+" should build once");
  assert.equal(jobs.length,0,file+" should not keep polling");
  if(file==="zone-assets")assert.equal(w.ZoneAssets.stats.zones,0);
}
for(const file of ["real-details","zone-assets","gate-plaza","gate-fence"]){
  for(const mode of ["delayed","ready","off","error","absent"])exercise(file,mode);
}
// Render the landmark geometry in the existing headless fixture and verify
// that the late grade was captured, not the raw mountain height.
let elapsed=0;
const lm=require("./landmark-water-init.cjs")(false,b=>{
  b.performance={now:()=>elapsed};
  b.Roads={ready:false};
},(boot,b,jobs)=>{
  elapsed=64000;
  boot();
  assert.equal(b.Landmarks.ready,false,"landmarks used the old terrain");
  assert.equal(b.__g.scene.children.length,0);
  Object.assign(b.Roads,{ready:true,groundHeight:()=>12.75});
  const rescheduled=jobs.filter(f=>f.name==="boot").slice(1);
  assert.equal(rescheduled.length,1);
  rescheduled[0]();
});
assert.equal(lm.Landmarks._dbg.gH(-200,-410),12.75);
console.log("PASS delayed road surfaces and optional road fallbacks");
