// node tests/kit-rows.cjs
// Load a real kit and inspect changes between frames, including roof height edits.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib"),T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const roof=z.gunzipSync(fs.readFileSync(require.resolve("../kit/roof-more.kit.gz")));
async function test(shift){
  const draws=[],props={__webglTexture:{},__version:0};
  const gl={isContextLost:()=>false,getExtension:()=>null,pixelStorei(){},
    texSubImage2D(target,level,x,y,w,h,fmt,type,data,offset){
      assert.equal(data,f.rows);
      assert.equal(offset,(y*width+x)*4);
      assert(x>=0&&w>0&&x+w<=width&&h>=1);
      draws.push([y,h,x,w]);
    }};
  const renderer={capabilities:{isWebGL2:true},domElement:new EventTarget(),getContext:()=>gl,
    state:{activeTexture(){},bindTexture(){}},properties:{get(){return props;}}};
  const world={THREE:T,MemDiet:{tableShift:shift},__g:{renderer,camera:new T.PerspectiveCamera(),scene:new T.Scene()}};
  const noop=()=>{};
  new Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",code)(
    world,{href:"https://local.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,
    async()=>({ok:true,arrayBuffer:async()=>roof.buffer.slice(roof.byteOffset,roof.byteOffset+roof.byteLength)}));
  const f=await world.Kit.load("roof-more");assert(f);
  // A slot stores a zero-based index into this family's immutable parts.
  assert.equal(f.part.BYTES_PER_ELEMENT,1);
  for(const count of [256,257]){
    const parts=Array.from({length:count},(_,i)=>({...f.parts[0],id:"test-"+i}));
    const a=new f.constructor("boundary",{...f.D,J:{...f.D.J,parts}});
    assert.equal(a.part.BYTES_PER_ELEMENT,count===256?1:2);
    a.add(count-1,10,11,-12,{});
    assert.equal(a.part[0],count-1);
    a.grow(a.cap+1);
    assert.equal(a.part[0],count-1);
    a.add(0,13,14,15,{});
    assert.equal(a.part[1],0);
    assert.equal(a.part.length,a.cap);
  }
  // Replay observed counts from a solo walk. Grow only at an actual boundary.
  for(const [name,n] of [["street",7575],["green",13505]]){
    const family=new f.constructor(name,f.D),full=new f.constructor("other",f.D);
    const bytes=a=>[a.rows,a.ball,a.part,a.lim,a.on,a.home].reduce((s,v)=>s+v.byteLength,0);
    let sum=bytes(family),original=bytes(full);
    for(let i=0;i<n;i++){
      if(i===family.cap){family.grow(i+1);sum+=bytes(family);}
      if(i===full.cap){full.grow(i+1);original+=bytes(full);}
      if(i<2048)assert.equal(family.cap,full.cap,"do not preallocate on startup");
      family.add(0,i,-10,70,{});full.add(0,i,-10,70,{});
    }
    assert(family.cap<=(name==="street"?8192:16384),"large unused mobile table: "+name);
    assert(sum<original,"extra allocation during growth");
    for(const [key,k] of [["rows",12],["ball",4],["lim",3],["part",1],["on",1],["home",1]]){
      assert.deepEqual(family[key].subarray(0,n*k),full[key].subarray(0,n*k));
    }
    assert(sum-bytes(family)<original-bytes(full),"copying more data when switching tables");
    for(let i=n;i<36000;i++){
      if(i===family.cap)family.grow(i+1);
      if(i===full.cap)full.grow(i+1);
      assert(family.cap>i&&family.cap<=full.cap,"surprise overflow at "+i);
    }
  }
  const target=1<<(shift||10);
  for(const table of [f.uI,f.main.u,f.shade.u]){
    assert.equal(table.value.image.width,target,"mobile table too wide");
    assert(table.value.image.height<=target);
  }
  f.grow(8192);
  const t=f.uI.value,{width,height}=t.image;
  props.__version=t.version;
  // Explicit reservations for the rail batch must fit to the last row.
  assert.equal(height,Math.ceil(8192*3/width),"oversized preallocated table");
  const boundary=Math.floor(width/3);
  // Repeated changes on one item, crossing from the first row into the second.
  for(let i=0;i<4096;i++)f.write(boundary,0,i,2,-3,{});
  assert(f.dirty.length<=height,`${f.dirty.length} changes retained for a texture with ${height} rows`);
  assert.equal(f.rows[boundary*12],4095);
  function flush(expected){
    f.flush(renderer);
    assert.deepEqual(draws.splice(0),expected.map(([y,h,x=0,w=width])=>[y,h,x,w]));
    f.flush(renderer);assert.deepEqual(draws,[]);
  }
  flush([[0,2]]);
  // The external roof code calls dirty.push after adjusting heights in place.
  // Reverse order, duplicates, adjacent updates and one-row gaps.
  const at=row=>Math.ceil(row*width/3);
  for(const y of [12,10,7,7,5,4,0])f.dirty.push(at(y));
  flush([[0,1],[4,4],[10,3]]);
  const last=f.cap-1;
  f.dirty.push(last);flush([[height-1,1,last*3%width,3]]);
  // One row can be uploaded directly from the shared table. Edits may
  // arrive out of order and a duplicate must not shrink the range.
  const a=at(3)+4,b=a+7;
  for(const i of [a+1,b,a,b-1])f.dirty.push(i);
  flush([[3,1,a*3%width,(b-a+1)*3]]);
  f.write(0,0,1,2,3,{});
  flush([[0,1,0,3]]);
  f.dirty.push(boundary);
  flush([[0,2]]);
  // When the entire texture needs an upload, no pending rows may leak.
  props.__version=-1;
  f.dirty.push(at(8));flush([]);
  assert(t.version>1);
  props.__version=t.version;
  f.dirty.push(at(2));flush([[2,1,at(2)*3%width,3]]);
  f.dirty.push(at(5));f.grow(f.cap+1);
  assert.notEqual(f.uI.value,t);assert.equal(f.rows[boundary*12],4095);
  assert(f.cap>=16384,"incremental allocation lost geometric growth");
  props.__version=f.uI.value.version;
  f.dirty.push(at(13));flush([[13,1,at(13)*3%width,3]]);
  // A hint must never cause a bigger later table than adding one at a time.
  const base=new f.constructor("plain",f.D),hint=new f.constructor("hint",f.D);
  hint.reserve(14520);
  assert.equal(hint.uI.value.image.height,Math.ceil(14520*3/width));
  const before=hint.rows;
  hint.add(0,4,9,12,{});
  hint.reserve(30000); // A repeated layout pass must not grow a live batch.
  assert.equal(hint.rows,before);
  for(let i=1;i<=50000;i++){
    if(i>base.cap)base.grow(i);
    if(i>hint.cap)hint.grow(i);
    if(i>=14520)assert(hint.cap<=base.cap&&hint.cap>=i);
    if(i===23658)assert(hint.cap<base.cap,"all surveyed roofs still allocate a double table");
  }
  assert.equal(hint.rows[0],4);assert.equal(hint.on[0],1);
  // The facade header declares an upper bound before its first instance.
  const head=z.gunzipSync(fs.readFileSync(require.resolve("../kit/facade-place.gz"))).toString();
  const n=JSON.parse(head.slice(0,head.indexOf("\n"))).n;
  const facade=await world.Kit.load("facade");
  facade.grow(n);
  assert.equal(facade.uI.value.image.height,Math.ceil(n*3/width));
  const reserved=facade.rows;facade.grow(n);
  assert.equal(facade.rows,reserved);
  assert(facade.cap>=n&&facade.ball.length===4*facade.cap);
  // Compare the row and its culling bounds for the different transform inputs.
  const pose=(o,x=3,y=4,z=-2)=>{
    f.write(0,0,x,y,z,o);
    return [...f.rows.slice(0,12),...f.ball.slice(0,4),...f.lim.slice(0,3)];
  };
  const size=[1.25,.75,1.5],yaw=.73,tilt=[.17,-.09];
  const r=new T.Quaternion().setFromEuler(new T.Euler(tilt[0],yaw,tilt[1],"XZY"));
  const q=r.toArray(),m=new T.Matrix4().compose(new T.Vector3(3,4,-2),r,new T.Vector3(...size));
  const expected=pose({q,size});
  assert.deepEqual(pose({yaw,tilt,s:size}),expected);
  assert.deepEqual(pose({q:q.map(v=>-v),yaw:2,tilt,m,size,s:3}),expected);
  assert.deepEqual(pose({m,s:size},0,0,0),expected);
  const scalar=f.parts[0].mode?[2,1,1]:[2,2,2];
  assert.deepEqual(pose({m,s:2}),pose({q,size:scalar}));
  assert.deepEqual(pose({m,size,s:4}),expected);
  let copied=0;
  const options=Object.freeze({m,get unused(){copied++;}});
  assert.deepEqual(pose(options,0,0,0),expected);
  assert.equal(copied,0,"matrix placements copied the entire options object");
  // The next yaw-only placement must not inherit a scale or a tilt.
  assert.deepEqual(pose({}),pose({q:[0,0,0,1],size:[1,1,1]}));
  console.log("PASS kit row updates",width,height,"including restoration and growth");
}
(async()=>{for(const shift of [undefined,9,8])await test(shift);})().catch(e=>{console.error(e);process.exitCode=1;});
