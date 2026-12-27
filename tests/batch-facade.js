// node tests/run.js tests/batch-facade.js
// Scan from the street with near windows attached, then cross both detail thresholds.
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
function setup(){
  const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(55,16/9,.1,450);
  const renderer=new T.WebGLRenderer({antialias:false});
  renderer.setSize(320,180);
  const mat=new T.MeshBasicMaterial({color:0x78a86d}),parents=[new T.Group(),new T.Group()];
  scene.add(...parents);
  const panes=FacadeInstances.create((tile,u,v)=>[u,v]);
  panes.define(1,{left:.55,right:3.05,bottom:.42,top:3.2,depth:.22,frame:.07,
    verticals:[.5],frameColor:"#cccccc",revealColor:"#bbbbbb",glassTile:2});
  const walls=[];
  for(let i=0;i<8;i++){
    const x=(i-4)*3.6,geo=new T.BufferGeometry(),grouped=i%2===0;
    geo.setAttribute("position",new T.Float32BufferAttribute([
      x,-2.3,0,x+3.6,-2.3,0,x+3.6,-1.5,0,x,-1.5,0,
      x,-1.5,0,x+3.6,-1.5,0,x+3.6,2.3,0,x,2.3,0],3));
    geo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
    if(grouped)geo.addGroup(0,12,0);
    const mesh=new T.Mesh(geo,grouped?[mat]:mat),b={dong:String(i+1),mesh,bb:[x,0,x+3.6,0]};
    mesh.name="block-"+i;
    walls.push(mesh);parents[i>>2].add(mesh);
    const acc={indices:[0,1,2,0,2,3]};
    panes.begin(b,acc);
    panes.record(b,acc,1,[x,0],[x+3.6,0],[0,1],-1.5,2.3);
    panes.bind(mesh,[b],scene,mesh);
  }
  window.__g={renderer,camera,scene,panes,walls,parents};
  window.queue=[];window.requestAnimationFrame=f=>queue.push(f);window.setInterval=()=>0;
  window.BuildQueue={slices(k,work){while(!work(Infinity)){} }};
  camera.position.z=20;panes.update(__g,false);renderer.render(scene,camera);
  window.nearFirst=renderer.info.render.triangles;
}
function inspect(){
  const g=__g,{renderer,camera,scene,panes,walls,parents}=g,api=StaticBatch;
  const advance=()=>queue.shift()();
  for(let j=0;j<2;j++){
    api.scan();for(let i=0;api.stats().busy&&i<1500;i++)advance();
  }
  function frame(z){
    camera.position.z=z;camera.updateMatrixWorld();panes.update(g,false);
    // Distant objects refresh every eight views.
    for(let i=0;i<9;i++)renderer.render(scene,camera);
    return renderer.info.render.triangles;
  }
  const close=frame(20),batched=walls.filter(o=>o.layers.__veiled).length;
  const far=frame(125),again=frame(20),released=frame(240);
  const left=panes.stats.residentDetails;
  // A new sign arrives below a whole block that the renderer stopped visiting.
  for(let i=0;i<16&&!(scene.__left?.includes(parents[0])&&SceneRest.frame===scene.__at+1);i++)renderer.render(scene,camera);
  const asleep=scene.__left?.includes(parents[0]);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1,1),walls[1].material);
  sign.userData.noBatch=true;sign.position.z=1;parents[0].add(sign);
  renderer.render(scene,camera);const attached=renderer.info.render.triangles;
  parents[0].remove(sign);sign.geometry.dispose();
  scene.remove(parents[0]);const half=frame(125);
  scene.add(parents[0]);const back=frame(125),rebuilt=frame(20);
  return {nearFirst,close,batched,far,again,released,left,asleep,attached,half,back,rebuilt,
    gl:renderer.getContext().getError(),error:api.fail||api.err?.message};
}
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:320,height:180}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    for(const name of ["three.min.js","scene-rest.js","facade-opening.js","facade-instances.js"])
      await page.addScriptTag({path:path.resolve(name)});
    await page.evaluate(setup);
    await page.addScriptTag({path:path.resolve("static-batch.js")});
    const q=await page.evaluate(inspect);console.log(q);
    assert.deepEqual(errors,[]);assert.equal(q.gl,0);assert(!q.error,q.error);
    assert.equal(q.batched,8);
    assert.equal(q.left,0);
    assert.equal(q.asleep,true);
    assert.equal(q.attached,34,"a new street sign appears on the first frame");
    for(const n of [q.close,q.again,q.rebuilt])assert.equal(n,q.nearFirst,"one set of near frames");
    for(const n of [q.far,q.released,q.back])assert.equal(n,32,"eight plinths and eight complete flat bays");
    assert.equal(q.half,16,"removed blocks leave no detached draws");
    console.log("PASS facade batching across near, far, eviction, detach and reattach");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
