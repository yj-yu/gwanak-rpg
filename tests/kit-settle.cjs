// node tests/kit-settle.cjs
// Fit real fixture code to overlapping road, gutter and pedestrian surfaces.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js");
const src=require("node:fs").readFileSync(require.resolve("../kit-street.js"),"utf8");
const start=src.indexOf("function* settle(list)"),end=src.indexOf("API.flush=0",start);
assert(start>0&&end>start);
const assemble=new Function("window","R","T","API","put","cnt","road","surf","Map=globalThis.Map","Float64Array=globalThis.Float64Array",
  "const UP=new T.Vector3(0,1,0),_n=new T.Vector3(),_q=new T.Quaternion(),_y=new T.Quaternion();"+
  src.slice(start,end)+"return settle;");
const fixture=(kind,id=kind,x=0,z=0)=>({kind,x,z,id,yaw:.35,rx:.36,rz:.21});
function replay(lean){
  const R={root:new T.Group()},API={flush:0},w={},hits=[],calls={},data=new Map(),saved=new Map();
  const road=(x,z)=>4+.125*x-.0625*z;
  function lane(type,lift){
    const g=new T.BufferGeometry(),p=[];
    for(const [x,z] of [[-1,-1],[-1,1],[1,1],[1,-1]])p.push(x,road(x,z)+lift,z);
    g.setAttribute("position",new T.Float32BufferAttribute(p,3));
    g.setAttribute("uv",new T.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));
    g.setIndex([0,1,2,2,3,0]);g.computeBoundingSphere();
    const m=new T.Mesh(g);m.name="roads-"+type;R.root.add(m);
    for(const [k,a] of [["p",g.attributes.position],["uv",g.attributes.uv],["i",g.index]]){
      data.set(a,a.array);saved.set(a,a.array.slice());
      Object.defineProperty(a,"array",{get(){
        const name=type+":"+k;calls[name]=(calls[name]||0)+1;
        return data.get(a);
      }});
    }
  }
  lane("asphalt",0);lane("plain",.03125);lane("sidewalk",.125);lane("walkway-tile",.09375);
  let borrowed=0;
  if(lean)w.MemDiet={batchView(a){borrowed++;return data.get(a);}};
  const counters={},settle=assemble(w,R,T,API,(...a)=>hits.push(a),k=>counters[k]=(counters[k]||0)+1,road,road);
  const batch=[fixture("road"),fixture("gutter"),fixture("walk"),fixture("walk","miss",10,12)];
  for(const step of settle(batch)){}
  assert.equal(API.flush,4);assert.equal(counters.flushSkip,1);
  assert.deepEqual(hits.map(r=>r[0]),["road","gutter","walk"]);
  for(let i=0;i<3;i++){
    assert(Math.abs(hits[i][2]-(4.0006+[0,.03125,.125][i]))<1e-7);
    const up=new T.Vector3(0,1,0).applyQuaternion(new T.Quaternion(...hits[i][4].q));
    assert(up.distanceTo(new T.Vector3(-.125,1,.0625).normalize())<1e-7);
  }
  for(const [a,v] of data)assert.deepEqual(v,saved.get(a));
  assert(!Object.keys(calls).some(k=>k.endsWith(":uv")),"fitting never needs texture coordinates");
  if(lean){assert.equal(borrowed,8);assert.deepEqual(calls,{},"keep compressed attributes intact");}
  else assert.equal(Object.keys(calls).length,8);
  // Late tiles never use plain ground. Empty and road-only batches are cheaper still.
  if(lean){
    for(const [kind,n] of [["walk",6],["road",2],["gutter",4],["",0]]){
      borrowed=0;
      const before=hits.length,steps=[...settle(kind?[fixture(kind)]:[])];
      assert.equal(borrowed,n,"only eligible surfaces for "+(kind||"empty"));
      assert.equal(hits.length,before+Number(!!kind));
      if(kind)assert.deepEqual(hits.at(-1),hits.find(r=>r[0]===kind));
      else assert.equal(steps.length,0);
    }
    assert.equal(API.flush,7);
  }
  return hits.slice(0,3);
}
assert.deepEqual(replay(false),replay(true));

// A nearby patch across a 32 m boundary supports a cover's corner.
// Distant compressed tiles and a sidewalk near a road-only sample stay cold.
function locality(sign){
  const R={root:new T.Group()},API={flush:0},seen=[],owner=new Map();
  function tile(key,x,z,width,type="asphalt",bounds=true){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(
      [[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([i,j])=>[x+i*width,0,z+j*width]),3));
    g.setIndex([0,1,2,0,2,3]);
    if(bounds)g.computeBoundingSphere();
    const m=new T.Mesh(g);m.name="roads-"+type;R.root.add(m);
    owner.set(g.attributes.position,key);owner.set(g.index,key);
  }
  const x=32*sign-.2,z=-32*sign-.2;
  tile("distant",x+120,z-140,10);
  tile("edge",x+.45,z+.45,.05);
  tile("no bounds",x,z,.1,"asphalt",false);
  tile("walk",x,z,1,"sidewalk");
  tile("path",x-150,z,1,"walkway-tile");
  tile("drain",x+160,z,1,"plain");
  tile("other",x,z+150,2);
  const w={MemDiet:{batchView(a){seen.push(owner.get(a));return a.array;}}};
  const missing=[],hits=[];
  const settle=assemble(w,R,T,API,(...r)=>hits.push(r),()=>{},()=>0,
    (x,z)=>{missing.push([x,z]);return 0;});
  const cover={...fixture("road","cover",x,z),rx:.45,rz:.45,yaw:0,must:true};
  const batch=[cover,fixture("walk","dot",x-150,z),fixture("gutter","drain",x+160,z)];
  const saved=structuredClone(batch);
  for(const step of settle(batch)){}
  // The centre and the +x,+z corner have actual support. Only the other
  // three points may use the plaza fallback, in either signed tile.
  assert.deepEqual(missing,[[x-.45,z-.45],[x+.45,z-.45],[x-.45,z+.45]]);
  assert.equal(hits[0][0],"cover");assert.equal(hits[0][2],.0006);
  assert(!batch.some(it=>"p" in it),"fitting retained per-point objects on the input");
  assert.deepEqual(batch,saved);
  assert.deepEqual(seen,["edge","edge","no bounds","no bounds","path","path","drain","drain"]);
}
locality(1);locality(-1);

// Empty spans inside a nearby tile need no per-cell lookup. Two wide
// rows include negative coordinates, grid boundaries and many collisions.
function sparse(){
  let reads=0;
  class Trace extends Map{get(k){reads++;return super.get(k);}}
  const R={root:new T.Group()},api={flush:0},hits=[],batch=[];
  const g=new T.BufferGeometry(),p=[],ix=[];
  for(let i=-512;i<512;i++)for(const z of [-3,1]){
    const x=2*i+1,y=i%16,n=p.length/3;
    p.push(x-.9,y,z-.9,x+.9,y,z-.9,x+.9,y,z+.9,x-.9,y,z+.9);
    ix.push(n,n+1,n+2,n+2,n+3,n);
    if(i%127===0)batch.push(fixture("road",String(batch.length),x,z));
  }
  g.setAttribute("position",new T.Float32BufferAttribute(p,3));
  g.setIndex(ix);g.computeBoundingSphere();
  const m=new T.Mesh(g);m.name="roads-asphalt";R.root.add(m);
  const run=assemble({},R,T,api,(...r)=>hits.push(r),()=>{},()=>0,()=>0,Trace);
  for(const step of run(batch)){}
  assert.equal(hits.length,batch.length);
  for(let i=0;i<batch.length;i++){
    const b=batch[i];
    assert.equal(hits[i][0],b.id);
    assert.equal(hits[i][2],(b.x-1)/2%16+.0006);
  }
  assert(reads<1000,"empty cells still looked up "+reads+" times");
}
sparse();

// Aluminium extends 8 mm below a stud's origin. Keep its clearance over
// a normal stripe, but avoid the same 26 mm lift over unmarked asphalt.
function studs(){
  const R={root:new T.Group()},hits=[],calls=[];
  const road=(x,z)=>4+.0625*x;
  function stripe(name,x,width,lift){
    const g=new T.BufferGeometry();
    const p=[[-1,-1],[-1,1],[1,1],[1,-1]].flatMap(([i,z])=>{
      const X=x+width*i;return [X,road(X,z)+lift,z];
    });
    g.setAttribute("position",new T.Float32BufferAttribute(p,3));
    g.setIndex([0,1,2,0,2,3]);g.computeBoundingSphere();
    const m=new T.Mesh(g);m.name="roads-"+name;R.root.add(m);
  }
  stripe("asphalt",0,10,0);
  stripe("plain",0,1,.025);
  stripe("plain",3,.1,.005);
  stripe("plain",-2.925,.05,.0093); // thinner than the usual stripe
  stripe("plain",6.075,.05,.025); // covers just the right corners
  stripe("plain",-6,1,.14); // high curb is not road paint
  const settle=assemble({MemDiet:{batchView(a){calls.push(a);return a.array;}}},R,T,{flush:0},
    (...a)=>hits.push(a),()=>{},road,road);
  const lifts=[[-8,.0006],[-3,.008],[0,.026],[3,.0056],[6,.026],[-6,.0006]];
  const batch=lifts.map(([x])=>({id:"road-stud",kind:"road",top:1,x,z:0,rx:.05,rz:.05,yaw:0}));
  for(const _ of settle(batch)){}
  assert.equal(hits.length,lifts.length);
  for(const [i,[x,lift]] of lifts.entries()){
    const [id,u,y,v,o]=hits[i];
    assert.equal(id,"road-stud");assert.equal(u,x);assert.equal(v,0);
    assert(Math.abs(y-road(x,0)-lift)<1e-6,"road stud height at x="+x);
    const up=new T.Vector3(0,1,0).applyQuaternion(new T.Quaternion(...o.q));
    assert(up.distanceTo(new T.Vector3(-.0625,1,0).normalize())<1e-7);
  }
  assert.equal(calls.length,12);assert.equal(new Set(calls).size,12,"no extra surface pass");

  // Check both sides of the compact link and per-fixture tag limits. A stud on
  // bare pavement must never inherit a later stud's stripe, even in a long chain.
  let doubles=0;
  class Heights extends Float64Array{constructor(n){super(n);doubles+=this.length;}}
  for(const [n,paint] of [[1536,0],[6553,7],[6554,53],[8192,8192],[8193,8193]]){
    const rows=Array.from({length:n},(_,i)=>({...batch[i===0?0:2],id:i,top:i<paint}));
    let seen=0;
    doubles=0;
    const fit=assemble({},R,T,{flush:0},(id,x,y,z)=>{
      assert.equal(id,seen++);
      const lift=id>0&&id<paint ? .026 : .0006;
      assert(Math.abs(y-road(x,z)-lift)<1e-6,"wrong stripe at "+id+" of "+n);
    },assert.fail,road,road,Map,Heights);
    for(const _ of fit(rows)){}
    assert.equal(seen,n);
    assert(doubles<=15*n+5*paint,"unused second height rows for "+(n-paint)+" fixtures");
  }
}
studs();

console.log("PASS road, drain and tile fitting without restoring UVs or changing heights and normals");
