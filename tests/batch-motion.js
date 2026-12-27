// node tests/run.js tests/batch-motion.js
// A tilt that changes sign must not leave the stored front of the panel on screen.
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
function pivotSetup(){
  const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(55,16/9,.1,450);
  const renderer=new T.WebGLRenderer({antialias:false});
  renderer.setSize(320,180);
  const mat=new T.MeshBasicMaterial({color:0x608889}),row=[];
  for(let i=0;i<14;i++){
    const m=new T.Mesh(new T.BoxGeometry(1,1,.1),mat);
    m.position.x=i-7;
    if(i<2||i===8)m.rotation.x=.31;
    if(i===2||i===3||i===9)m.rotation.z=.51;
    if(i===10)m.rotation.y=.21;
    row.push(m);
    scene.add(m);
  }
  window.queue=[];window.requestAnimationFrame=f=>queue.push(f);window.setInterval=()=>0;
  window.__g={renderer,scene,camera,row};
  window.BuildQueue={slices(k,work){while(!work(Infinity)){} }};
  camera.position.z=16;
  renderer.render(scene,camera);
}
function pivotInspect(){
  const g=__g,{renderer,scene,camera,row}=g,api=StaticBatch;
  const scan=()=>{
    api.scan();for(let i=0;api.stats().busy&&i<1500;i++)queue.shift()();
  };
  const frame=()=>renderer.render(scene,camera);
  const veiled=()=>row.map(o=>+!!o.layers.__veiled).join("");
  scan();
  row[8].rotation.x=.33;row[9].rotation.z=-.51;row[10].rotation.y=-.21;
  row[11].scale.z=.45;
  frame();scan();
  for(let i=0;i<9;i++)frame();
  const settled=veiled();
  row[0].rotation.x=-.31;row[1].rotation.x=-.31;
  row[2].rotation.z=-.51;row[3].rotation.z=-.51;
  row[4].scale.y=.6;row[5].scale.y=.6;
  row[6].scale.z=.72;row[7].scale.z=.72;
  frame();
  const first=veiled();
  for(let i=0;i<9;i++)frame();
  return {settled,first,later:veiled(),gl:renderer.getContext().getError(),error:api.fail||api.err?.message};
}
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:320,height:180}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    for(const name of ["three.min.js","scene-rest.js"])
      await page.addScriptTag({path:path.resolve(name)});
    await page.evaluate(pivotSetup);
    await page.addScriptTag({path:path.resolve("static-batch.js")});
    const q=await page.evaluate(pivotInspect);console.log(q);
    assert.deepEqual(errors,[]);assert.equal(q.gl,0);assert(!q.error,q.error);
    assert.equal(q.settled,"11111111000011","panels moving between scans stay live");
    assert.equal(q.first,"00000000000011","the first view uses current tilts and scales");
    assert.equal(q.later,q.first,"the old panel must not reappear");
    console.log("PASS pivot, tilt, height and depth at rest and in motion");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
