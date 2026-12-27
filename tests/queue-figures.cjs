// node tests/queue-figures.cjs
// Exercise the real scenery, people and visibility timer. The queue is
// decorative. No vehicle, network or save session is needed.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const src=read("assets.js"),d=read("details.js");
const lib=src.split("\n").find(l=>l.includes("API._lib={"));
const cut=src.indexOf("if(document.currentScript?.hasAttribute");
const a=d.indexOf("let kickRows"),b=d.indexOf("/* 11)"),c=d.indexOf("/* 12)"),end=d.indexOf("let last=",c);
assert(lib&&cut>0&&a>0&&a<b&&b<c&&c<end);
const pose=src.slice(0,cut)+"API.ready=true;const route={};"+lib+
  "window.advance=animate;window.rigs=RIGS;})();";
const queue=d.slice(0,a)+d.slice(b,c)+
  "const birds=[],ducks=[],bim=new T.InstancedMesh(new T.BoxGeometry(),MAT,1),jc=null,birdSpan={};"+d.slice(end);
// Run the rail generator before, and after, the queue. Both read the same
// temporary road profiles, including when the queue was loaded on demand.
function roadRows(w,strip){
  const src=read("roads.js"),rail=read("kit-rail.js"),R=w.Roads;
  const a=src.search(/(?:const|let) KERBS=\[\]/),b=src.indexOf("function sidewalkStrip(",a);
  const start=rail.indexOf("function* kerbs()"),end=rail.indexOf("function stones(",start);
  assert(a>=0&&b>a&&start>=0&&end>start);
  new Function("API","window","qs",src.slice(a,b))(R,w,new URLSearchParams());
  R.kerbs().push([1,[]],[0,new Float32Array(strip)]);
  const run=new Function("R","ST","side","stones","outer",rail.slice(start,end)+";return kerbs();");
  const iter=run(R,{},()=>[1,0],()=>1,()=>{});
  return pause=>{
    if(pause){assert.equal(iter.next().done,false);return;}
    for(const _ of iter){}
  };
}
function start(tier,accessory=false,legacy=false,walk=null){
  const GFX={tier},w={GFX},doc={hidden:false,body:{appendChild(){}},createElement:()=>({})};
  new Function("THREE","window","document","location","GFX",pose)(T,w,doc,{search:""},GFX);
  const A=w.ASSETS,L=A._lib;
  if(legacy)delete L.buildWaiting;
  if(accessory)A.hooks.body.push((ex,parts,H)=>parts.push(H.box("#123456",0,1.15,.2,.1,.1,.1)));
  let hour=8,now=0,frame,day=1;
  const G=w.__g={scene:new T.Scene(),camera:new T.PerspectiveCamera(),speed:1,P:{x:0,z:0},
    hourOf:()=>hour,wday:()=>day,hAt:()=>2,standingHeight:()=>2,
    STOPS:[{id:"gate",shel:[{x:0,z:0,ry:0}]}]};
  let rails;
  if(walk){
    const floor=(x,z)=>2+x*.04+z*.02;
    const height=walk==="entrance"?.63:.2;
    const w0=walk==="edge"?2.25:2.8,top=walk==="normal"?.15:.03;
    const strip=[];
    for(let x=-14;x<=2;x+=2)strip.push(x,-2,0,1,top,w0);
    w.Roads={
      ready:true,lift:(x,z)=>floor(x,z)+height-2,groundHeight:floor,
      isSidewalk:()=>true,isRoad:()=>false,isCrosswalk:()=>walk==="crossing",
      fixtureH:(x,z)=>floor(x,z)+.2,kerbs:()=>[[1,[]],[0,new Float32Array(strip)]]
    };
    G.standingHeight=(x,z)=>floor(x,z)+height;
    if(walk.startsWith("order")){
      w.KitNature={off:true};
      rails=roadRows(w,strip);
      if(walk==="order-rail")rails();
      if(walk==="order-yield")rails(true);
      if(walk==="order-off")w.KitRail={off:true};
    }
  }
  new Function("THREE","window","document","performance","requestAnimationFrame","console","Roads",queue)(
    T,w,doc,{now:()=>0},f=>frame=f,{warn:(k,e)=>{throw e;},log(){}},w.Roads);
  const people=G.scene.children.filter(m=>m.userData.q);
  assert.equal(A.details.queue,10);assert.equal(people.length,10);
  function show(distance,h=8,d=1){
    hour=h;day=d;G.camera.position.set(0,4,distance);
    const fn=frame;frame=null;fn(now+=300);assert(frame);
    w.advance(.016,G.camera);G.scene.updateMatrixWorld(true);
    return people.filter(m=>m.visible);
  }
  if(walk==="order-queue"||walk==="order-yield")rails();
  return {w,A,L,G,show,people};
}
function lowPoint(m){
  let y=Infinity;
  m.traverseVisible(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    y=Math.min(y,g.boundingBox.clone().applyMatrix4(o.matrixWorld).min.y);
  });
  return y;
}
for(const tier of ["low","high"]){
  const {w,G,L,show,people}=start(tier);
  assert.equal(show(10).length,10);
  const base=people.map(lowPoint);
  assert.equal(show(tier==="low"?110:145).length,10,"the line remains visible");
  for(const [i,p] of people.entries()){
    assert(Math.abs(lowPoint(p)-base[i])<.0001,"still standing on the ground beyond the animated limb cutoff");
  }
  assert.equal(w.rigs.size,0,"stationary people stay out of the per-frame walking loop");
  assert.equal(show(30,13).length,2);assert.equal(show(30,18).length,10);
  assert.equal(show(30,8,6).length,2);assert.equal(show(30,23).length,0);
  assert.equal(show(180).length,0);assert.equal(show(6).length,10);
  for(const p of people){
    const meshes=[];p.traverse(o=>{if(o.isMesh)meshes.push(o);});
    assert.equal(meshes.length,1,"one full silhouette per standing person");
    const body=meshes[0];assert(body.castShadow);
    const id=p.userData.q.i,kind=["fresh","fresh","senior","grad","fresh","senior","fresh","grad","fresh","tour"][id];
    L.setSeed(7000+id*31);
    const ref=L.buildPerson(kind);
    assert(ref.userData.rig&&w.rigs.has(ref),"moving people retain their animation");
    assert(p.scale.equals(ref.scale));
    assert.equal(p.position.x,-2.6-id*.85+(L.rnd()-.5)*.15);
    assert.equal(p.position.z,.45+(L.rnd()-.5)*.15);
    assert.equal(p.rotation.y,(L.rnd()-.5)*.6);
    let off=0;
    for(const mesh of ref.children){
      mesh.updateMatrix();
      const part=mesh.geometry.clone().applyMatrix4(mesh.matrix);
      for(const name of ["position","normal","color"]){
        const wanted=part.attributes[name].array,got=body.geometry.attributes[name].array;
        for(let i=0;i<wanted.length;i++)assert(Math.abs(got[i+off]-wanted[i])<.000001,name);
      }
      off+=part.attributes.position.array.length;
      part.dispose();
    }
    assert.equal(off,body.geometry.attributes.position.array.length);
  }
}
{
  const {show,people}=start("low",true);
  show(10);
  const body=people[0].children[0],extra=body.children[0];
  assert(extra.visible&&body.castShadow);
  show(60);assert(!extra.visible&&!body.castShadow);
  show(12);assert(extra.visible&&body.castShadow);
}
assert.equal(start("low",false,true).show(20).length,10,"earlier asset library still works");
// The 1 m mask says full-height pavement at a lowered crossing and
// just beyond its outer edge. Compare the actual kerb profile at the feet.
for(const mode of ["cut","edge","normal","crossing","entrance"]){
  const {show,people}=start("low",false,false,mode);
  const lift=mode==="edge"?0:mode==="cut"?.08:mode==="entrance"?.63:.2;
  assert.equal(show(10).length,10);
  for(const p of people){
    const {x,z}=p.position;
    assert(Math.abs(lowPoint(p)-(2+x*.04+z*.02+lift))<.0001,"actual shoe contact at "+mode);
  }
  show(180);show(10);
  for(const p of people)assert(Math.abs(lowPoint(p)-p.position.y)<.0001);
}
for(const mode of ["order-rail","order-queue","order-yield","order-off"]){
  const {w,people,show}=start("low",false,false,mode);
  assert.equal(show(10).length,10);
  for(const p of people){
    const {x,z}=p.position;
    assert(Math.abs(lowPoint(p)-(2+x*.04+z*.02+.08))<1e-5,mode+" lost the lowered kerb");
  }
  assert.equal(w.Roads.kerbs().length,0,mode+" retained the road profiles");
}
console.log("PASS complete waiting figures, exact pose, colours, accessories, seed, visibility times and animation scope");
