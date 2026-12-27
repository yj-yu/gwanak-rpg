// node tests/ground-occlusion.cjs
// The dark contact band crossed the windows of 80-1 from this point on the street.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.resolve(__dirname,"../render.js"),"utf8");
const script=src.slice(src.indexOf("const AO={mesh:"),src.indexOf("// 먼 나무 임포스터:"));
const T=require("../three.min.js");
function prepare(B,height,expired=false){
  const view=new T.PerspectiveCamera(57,896/560,.1,1600);
  view.position.set(157.9,58.406902093814935,-712.8);
  view.lookAt(150.9,58.560586106746086,-702.3);view.updateMatrixWorld();
  const G={scene:new T.Scene(),B,P:{},camera:view,hAt(){throw Error("use graded ground");}};
  let reads=0,peak=0;
  const win={Roads:{ready:false,groundHeight(x,z){reads++;return height(x,z);}},requestIdleCallback:fn=>idle.push(fn)};
  const P={ao:true,post:false},idle=[];
  const clock=expired?{now:()=>0}:performance;
  const {AO,tick}=new Function("G","T","window","document","P","performance",script+"\nreturn {AO,tick:aoTick};")(G,T,win,{},P,clock);
  tick();assert.equal(idle.length,0,"let the road elevations settle");
  win.Roads.ready=true;
  tick();tick();assert.equal(idle.length,1);
  win.__gwCtxLost=true;idle.shift()({timeRemaining:()=>0});assert(!AO.mesh);
  win.__gwCtxLost=false;tick();
  let turns=0;
  while(idle.length){
    assert(++turns<2500);
    const pre=reads;
    idle.shift()({timeRemaining:()=>0,didTimeout:expired});
    peak=Math.max(peak,reads-pre);
  }
  assert(peak<=(expired?6:1)*160&&reads>0);
  assert.equal(G.scene.children.length,1);
  assert.equal(AO.mesh.material.polygonOffsetFactor,0);
  const g=AO.mesh.geometry,index=g.index,version=index.version;
  assert.equal(index.usage,T.DynamicDrawUsage);
  const retained=reads;
  for(let i=0;i<12;i++)tick();
  assert.equal(index.version,version);
  G.P.inside=true;tick();assert(!AO.mesh.visible);
  G.P.inside=false;tick();assert(AO.mesh.visible);
  assert.equal(retained,reads);
  return {mesh:AO.mesh,AO,g,view,turns,peak,tick};
}
function rectangles(){
  const p=[[0,0],[10,0],[10,10],[0,10]],q=p.map(([x,z])=>[x+20,z]).reverse();
  const blocks=[{p},{p:q.concat([q[0]])}];
  const {AO,g,view,tick}=prepare(blocks,()=>0);
  view.position.set(5,3,10);tick();
  const full=g.drawRange.count,idx=g.index;
  const a=g.attributes.position,c=g.attributes.color;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i),base=x>15?20:0;
    if(c.getW(i))continue;
    assert(x<base||x>base+10||z<0||z>10,"shadows stay outside either winding");
  }
  blocks[0].collapsed=true;tick();
  assert(g.drawRange.count>0&&g.drawRange.count<full);
  const live=idx.array[0];
  blocks[1].collapsed=true;blocks[0].collapsed=false;tick();
  assert.notEqual(idx.array[0],live,"same number of buildings, different footprint");
  blocks[1].collapsed=false;tick();
  assert.equal(g.drawRange.count,full);
  view.position.set(2400,0,2400);tick();assert.equal(g.drawRange.count,0);
  view.position.set(5,3,10);tick();assert.equal(g.drawRange.count,full);
  assert.equal(idx,g.index);assert.equal(g,AO.mesh.geometry);
}
(async()=>{
  rectangles();
  const w=await require("./_campus.cjs")(),h=w.Roads.groundHeight;
  assert(w.Roads.ready&&w.__g.B.length>350);
  const {mesh,g,AO,view,turns,peak}=prepare(w.__g.B,h);
  // Real terrain, a coarse clock and only timed-out idle requests.
  const busy=prepare(w.__g.B,h,true);
  console.log("idle callbacks for the same street",turns,busy.turns);
  assert(busy.turns<=Math.ceil(turns/6));
  assert.deepEqual(busy.AO.data.all,AO.data.all);
  assert.deepEqual(busy.g.attributes.position.array,g.attributes.position.array);
  assert.deepEqual(busy.g.attributes.color.array,g.attributes.color.array);
  const ray=new T.Raycaster();
  for(let y=380;y<=381;y++){
    ray.setFromCamera(new T.Vector2(425.5/448-1,1-(y+.5)/280),view);
    assert(!ray.intersectObject(mesh,false).some(hit=>hit.distance<15.3),"no strip at the annex door");
  }
  const a=g.attributes.position,idx=AO.data.all;
  let top=-Infinity;
  for(let i=0;i<idx.length;i+=3){
    const [p,q,r]=[idx[i],idx[i+1],idx[i+2]].map(j=>new T.Vector3().fromBufferAttribute(a,j));
    const t=new T.Triangle(p,q,r),v=t.getMidpoint(new T.Vector3());
    assert(t.getNormal(new T.Vector3()).y>0,"no inside-out or degenerate faces");
    top=Math.max(top,v.y-h(v.x,v.z));
  }
  assert(top<.112&&idx.length>g.drawRange.count&&g.drawRange.count>0);
  console.log("PASS",JSON.stringify({buildings:AO.data.bands.length,triangles:idx.length/3,active:g.drawRange.count/3,turns,peak,top}));
})().catch(e=>{console.error(e);process.exitCode=1;});
