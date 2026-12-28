// node tests/kit-view-scratch.cjs
// The temporary visibility list is consumed inside list(). Reusing its
// largest allocation must not modify another room or pass's draw table.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js"),z=require("node:zlib"),fs=require("node:fs");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const gl={getExtension:()=>null,isContextLost:()=>false},renderer={getContext:()=>gl,properties:{get:()=>({})}};
const w={THREE:T},noop=()=>{},c=new T.PerspectiveCamera(67,1,.1,250);
let recording=false,bytes=0,planeReads=0,planeWrites=0;
function tracedPlanes(n){
  const v=new Float64Array(n);
  if(n!==24)return v;
  return new Proxy(v,{
    get(a,k){if(recording)planeReads++;return a[k];},
    set(a,k,x){if(recording)planeWrites++;a[k]=x;return true;}
  });
}
const trace=A=>class extends A{constructor(...a){super(...a);if(recording)bytes+=this.byteLength;}};
const fetch=async url=>{
  const file=new URL(url).pathname.split("/").pop();
  const b=z.gunzipSync(fs.readFileSync(__dirname+"/../kit/"+file));
  return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
};
Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch","Uint32Array","Uint16Array","Float64Array",code)(
  w,{href:"https://local.invalid/",search:""},{},performance,noop,noop,noop,fetch,trace(Uint32Array),trace(Uint16Array),tracedPlanes);
function draw(f,o){
  recording=true;
  f.list(renderer,c,o,o===f.shade);
  recording=false;
  const tex=o.u.value.image.data;
  const seen=[];
  for(let d=0;d<o.draws;d++)for(let i=0;i<o.arr.n[d];i++)seen.push(tex[tex[d]+i]);
  assert.equal(seen.length,o.inst);
  assert.equal(new Set(seen).size,seen.length);
  for(const id of seen)assert(f.on[id]);
  return seen;
}
(async()=>{
  const visits=[];
  for(const name of ["roof-more","cars","indoor-small","in-art","yard","street","in-lib"]){
    const s=w.Kit.stage(renderer,new T.Scene(),{low:true}),f=await s.load(name),b=s.batch(name);
    const n=visits.length?32:1311;
    for(let i=0;i<n;i++)b.put(f.parts[i%f.parts.length].id,0,0,-10,{far:150});
    const main=draw(f,f.main),shade=draw(f,f.shade);
    assert.equal(main.length,n);
    visits.push({f,s,b,main,shade});
  }
  assert.equal(planeWrites,24,"all families sharing this view need just six planes");
  for(const {s,f,b,main,shade} of visits.reverse()){
    assert.deepEqual(draw(f,f.shade),shade);
    assert.deepEqual(draw(f,f.main),main);
    b.hide(3,true);
    assert.deepEqual(draw(f,f.main),main.filter(i=>i!==3));
    b.hide(3,false);
    assert.deepEqual(draw(f,f.main),main);
    b.remove();s.dispose();
  }
  console.log("temporary visibility and slot allocations",bytes,"bytes",visits.length,"families");
  assert(bytes<30000,"small families must not allocate a separate large visibility list");
  // resize() in index.html can change the horizontal field of view without
  // changing camera movement, vertical field of view or the family revision.
  const s=w.Kit.stage(renderer,new T.Scene(),{low:true}),f=await s.load("cars");
  const parked=s.batch("cars");
  for(const x of [0,16,-16])parked.put("car-mid",x,0,-24,{far:160});
  for(const [width,height,n] of [[360,740,1],[740,360,3],[360,740,1]]){
    c.aspect=width/height;c.updateProjectionMatrix();
    const first=draw(f,f.main),shadow=draw(f,f.shade);
    f.stamp++;
    assert.deepEqual(first,draw(f,f.main),"stale view after resize "+width);
    assert.deepEqual(shadow,draw(f,f.shade),"stale shadow after resize "+width);
    assert.equal(first.length,n);
    console.log("PASS",width,height,first.length,shadow.length);
  }
  // A replacement camera can share all matrix values, and the same
  // camera can acquire a new projection or view without a new frame.
  const before=planeWrites;
  const update=cam=>{f.stamp++;recording=true;f.list(renderer,cam,f.main,false);recording=false;};
  const side=c.clone();
  update(side);
  assert.equal(planeWrites,before,"same projection and view");
  side.projectionMatrix.elements[8]=.9;
  update(side);assert.equal(planeWrites,before+24,"off-centre projection");
  side.position.x=4;side.updateMatrixWorld(true);
  update(side);assert.equal(planeWrites,before+48,"new view");
  const ortho=new T.OrthographicCamera();
  ortho.projectionMatrix.copy(side.projectionMatrix);ortho.matrixWorldInverse.copy(side.matrixWorldInverse);
  update(ortho);assert.equal(planeWrites,before+72,"different clip margin");
  update(c);assert.equal(planeWrites,before+96);
  assert.equal(f.main.inst,1,"restore the portrait list");
  parked.remove();
  // This cell crosses just one side of the view. The other five planes
  // already contain the entire cell, including both rows of cars.
  const row=s.batch("cars");
  for(let i=0;i<64;i++)row.put("car-mid",i%2?17:5,0,-24,{far:160});
  assert.equal(f.cells.size,1);
  planeReads=0;
  const seen=draw(f,f.main);
  assert.deepEqual(seen,row.ids.filter((_,i)=>!(i%2)));
  assert(planeReads>0&&planeReads<=4*(6+64),"retested planes that contained the cell: "+planeReads);
  c.aspect=2; c.updateProjectionMatrix();
  assert.deepEqual(draw(f,f.main),row.ids,"wide view accepts the cell");
  row.remove();s.dispose();
})().catch(e=>{console.error(e);process.exitCode=1;});
