// node --expose-gc tests/batch-cleanup.cjs
// Keep the GPU offsets and any externally owned geometry, without pinning
// every detached parent through a still populated draw group.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../static-batch.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);
  return src.slice(i,j);
}
function fixture(diet=true){
  return new Function("T","diet",`
    const API={groups:[]},G={scene:new T.Scene()},groups=new Map(),seen=new WeakMap(),meshes=new Set();
    const events=[],window=diet?{MemDiet:{unadopt:g=>events.push(g.name)}}:{};
    let now=1;
    const performance={now:()=>now};
    ${part("const inScene=","\n")}
    ${part("function veil(","const trash=")}
    ${part("function clean(){","/* 여럿이 나눠")}
    function make(key,size,sort=true){
      const g={key,nv:0,ready:true,items:[],drop(){
        events.push("drop"+key);groups.delete(key);API.groups=[...groups.values()];
      }};
      groups.set(key,g);API.groups.push(g);
      return function add(o,n){
        let r=seen.get(o);
        if(!r){
          r={o,g:o.geometry,own:o.layers,on:true,freed:diet,parts:[]};
          o.layers=r.veil=new T.Layers();seen.set(o,r);meshes.add(r);
        }
        const it={r,vb:g.nv,ib:g.nv*3,nv:size,g};g.nv+=size;
        r.parts.push(it);g.items.push(it);
        if(sort)g.order=g.items.slice().reverse();
        return g;
      };
    }
    return {make,scene:G.scene,API,events,meshes,seen,at(t){now=t;clean();}};
  `)(T,diet);
}
function populate(h,n,cut,size,sort,split){
  const a=h.make("A",size,sort),b=split&&h.make("B",size,false);
  const garden=new T.Group(),building=new T.Group();h.scene.add(garden,building);
  let saved,g;
  const material=new T.MeshBasicMaterial(),refs=[];
  for(let i=0;i<n;i++){
    const o=new T.Mesh(new T.BoxGeometry(),material);o.geometry.name=String(i);
    (i<cut?garden:building).add(o);g=a(o,i);if(b)b(o,i);
    if(i===0)saved=o.geometry;
    if(i<cut)refs.push(new WeakRef(o));
  }
  const own=h.seen.get(garden.children[0]).own;
  garden.removeFromParent();h.at(1);h.at(30001);
  assert.equal(g.items.length,n,"keep for 30 seconds");
  h.scene.add(garden);h.at(31000);
  garden.removeFromParent();h.at(33001);h.at(40000);
  assert.equal(h.meshes.size,n,"a return restarts the grace period");
  h.at(64001);
  assert.equal(garden.children[0].layers,own);
  assert.equal(h.seen.has(garden.children[0]),false);
  assert.equal(h.meshes.size,n-cut);
  assert.deepEqual(h.events,[],"no eager GPU readback");
  for(const q of h.API.groups){
    assert.equal(q.nv,size*n,"no repack");
    const offsets=Array.from({length:n-cut},(_,i)=>size*(i+cut));
    assert.deepEqual(q.items.map(it=>it.vb),offsets,"detached rows stay out of the draw list");
    if(q.order)assert.deepEqual(q.order.map(it=>it.ib),offsets.reverse().map(k=>k*3));
  }
  return {refs,saved,building};
}
(async()=>{
  for(const [n,cut,size,sort,split,diet] of [[32,10,320,true,true,true],[12,11,24,false,false,true],[18,3,360,true,false,false]]){
    const h=fixture(diet),{refs,saved,building}=populate(h,n,cut,size,sort,split);
    if(global.gc){
      for(let i=0;i<8;i++){await new Promise(f=>setImmediate(f));global.gc();}
      assert.equal(refs.filter(w=>w.deref()).length,0,"detached meshes are unreachable");
    }
    h.at(82000);
    assert.deepEqual(h.events,[]);
    building.removeFromParent();h.at(83000);h.at(114000);
    assert.equal(h.API.groups.length,0);
    if(diet)assert(h.events.indexOf(saved.name)>=0&&h.events.indexOf(saved.name)<h.events.indexOf("dropA"),
      "an external geometry can still recover before the buffer goes away");
    assert.equal(h.events.at(-1),split?"dropB":"dropA");
  }
  console.log("PASS mixed groups, temporary returns, offsets, release before disposal",global.gc?"and collection":"");
})().catch(e=>{console.error(e);process.exitCode=1;});
