// node tests/batch-upload.cjs
// Use the real generator, including yields, with a synchronous WebGL sink.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../static-batch.js"),"utf8");
function upload(src,sets,step,mem,math=Math,inspect,prepare){
  const take=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
  const window={__isMobile:true,MemDiet:mem},original=new WeakSet(),seen=new WeakSet();
  const digest=require("node:crypto").createHash("sha256");
  let binding,total=0,bytes=0,blocks=0,writes=0,peak=0,yields=0,checks=0;
  const gl={
    createBuffer:()=>({}),createVertexArray:()=>({}),deleteVertexArray(){},bindVertexArray(){},getParameter(){},
    bindBuffer(target,b){binding=b;},bufferData(target,n){binding.data=new Uint8Array(n);},
    bufferSubData(target,at,a){
      binding.data.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),at);
      total+=a.byteLength;writes++;
      if(!original.has(a.buffer)&&!seen.has(a.buffer)){
        seen.add(a.buffer);blocks++;bytes+=a.buffer.byteLength;
        peak=Math.max(peak,a.buffer.byteLength);
      }
    }
  };
  const Group=new Function("gl","T","window","inScene","Math",`
    const API={_until:0},MemDiet=window.MemDiet,seen=new WeakMap();
    ${take("const COPY=", "const BYTES=")}
    ${take("const BYTES=","// 한 번에")}
    ${take("const AR=","const DECAL=")}
    ${take("let inverse=","const uses=")}
    ${take("let MAPB=","    const W=256,H=")}
    }}
    return Group;
  `)(gl,T,window,()=>{checks++;return true;},math);
  for(const shapes of sets){
    const group=new Group("",null,Object.keys(shapes[0].attributes).sort());
    for(const g of shapes){
      for(const a of [...Object.values(g.attributes),g.index])if(a)original.add((mem?mem.peek(a):a.array).buffer);
      const it={r:{o:{geometry:g},g,parts:[]},start:0,count:g.index?.count||g.attributes.position.count};
      it.r.parts.push(it);group.items.push(it);
    }
    prepare?.(group);
    for(const unused of group.build()){yields++;step?.(group);}
    inspect?.(group);
    const id=group.geo.attributes.sbItem;
    for(const dest of group.bufs){
      if(dest!==id?.buffer){digest.update(dest.data);continue;}
      const width=shapes.length<=256?1:2;
      assert.equal(id.itemSize,1,"only one object number per vertex");
      assert.equal(id.type,width===1?5121:5123);
      assert.equal(id.elementSize,width);
      assert.equal(id.normalized,false);
      const values=width===1?dest.data:new Uint16Array(dest.data.buffer);
      assert.equal(values.length,group.nv);
      // Keep the original byte-level oracle by restoring the old padding here.
      const legacy=new Uint16Array(values.length*2);
      for(const [i,it] of group.items.entries()){
        for(let v=it.vb;v<it.vb+it.nv;v++){
          assert.equal(values[v],i);
          legacy[2*v]=values[v];
        }
      }
      digest.update(legacy);
    }
    if(shapes[0].checkIds)assert(id,"unpacked positions need an object number");
  }
  return {total,bytes,blocks,peak,writes,yields,checks,hash:digest.digest("hex")};
}
function shape(n,width,packed){
  const g=new T.BufferGeometry();
  const p=new Float32Array(n*3),c=new Float32Array(n*3),u=new Float32Array(n*2);
  for(let i=0;i<n;i++){
    p[3*i]=(i%211)*width;p[3*i+1]=i%33;p[3*i+2]=i%15;
    c[3*i]=(i%9)/8;c[3*i+1]=1;c[3*i+2]=.125;
    u[2*i]=i%4/3;u[2*i+1]=(i%9)/(width>1?4:8);
  }
  g.setAttribute("position",new T.BufferAttribute(p,3));
  g.setAttribute("color",packed?new T.Float16BufferAttribute(Uint16Array.from(c,T.DataUtils.toHalfFloat),3):new T.BufferAttribute(c,3));
  g.setAttribute("normal",packed?new T.Int8BufferAttribute(Int8Array.from(c,v=>v*128-2),3,true):new T.BufferAttribute(c,3));
  g.setAttribute("uv",packed?new T.Uint16BufferAttribute(Uint16Array.from(u,v=>v*65535),2,true):new T.BufferAttribute(u,2));
  g.setAttribute("extra",new T.Uint8BufferAttribute(Uint8Array.from(c,v=>v*251),3,true));
  g.setIndex(new T.BufferAttribute((n>65535?Uint32Array:Uint16Array).from({length:n},(_,i)=>n-i-1),1));
  return g;
}
// Bounds from different objects must not overwrite each other when building
// pauses, or when a now-hidden item leaves a hole in the original draw order.
{
  const mem={peek:a=>a.array,readBuf:(b,at,n,K)=>new K(b.data.buffer,at,n)};
  const decode=Function("window",code.slice(code.indexOf("function fetch(it,"),code.indexOf("let inverse="))+";return fetch;")({MemDiet:mem});
  const place=Function("upright","return ({"+code.slice(code.indexOf("  place(it,n){"),code.indexOf("  pick(cam,L,"))+"}).place;")(()=>true);
  const parts=[shape(51,.22,true),shape(4098,.11,false),shape(15006,.14,true)];
  for(const [i,g] of parts.entries()){
    for(const attr of ["normal","uv","color","extra"])g.deleteAttribute(attr);
    const pos=g.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setXYZ(j,pos.getX(j)-.1234-i*63.2,i-6.05,pos.getZ(j)*.0278+i);
  }
  upload(code,[parts],null,mem,Math,group=>{
    const bytes=new Uint16Array(group.out.position.b.data.buffer);
    group.data=new Float32Array(32*parts.length);
    const last=group.items.at(-1);
    for(const [n,it] of group.items.entries()){
      it.g=group;it.r.m=new T.Matrix4();
      place.call(group,it,n);
      const data=it.r.g.attributes.position.array;
      const restore=decode(it,"position",3,Float32Array);
      for(let c=0;c<3;c++){
        let lo=Infinity,hi=-Infinity;
        for(let j=c;j<data.length;j+=3){lo=Math.min(lo,data[j]);hi=Math.max(hi,data[j]);}
        const scale=Math.max((hi-lo)/65535,1e-9);
        assert.equal(group.data[32*n+24+c],Math.fround(scale));
        assert.equal(group.data[32*n+28+c],Math.fround(lo));
        for(let j=0;j<it.nv;j++){
          const v=typeof it.map==="number"?it.map+j:it.map[j];
          const word=Math.round((data[3*v+c]-lo)/scale);
          assert.equal(bytes[4*(it.vb+j)+c],word);
          assert.equal(restore[3*j+c],Math.fround(word*scale+lo));
        }
      }
    }
    const expected=decode(last,"position",3,Float32Array);
    group.items.shift();
    assert.deepEqual(decode(last,"position",3,Float32Array),expected);
    assert(group.ranges instanceof Float64Array,"one bounds buffer per packed group");
    assert.equal(group.ranges.length,6*parts.length);
    assert(group.items.every(it=>!Array.isArray(it.q)));
  });
  upload(code,[[shape(24,75,false)]],null,null,Math,group=>assert(!group.ranges));
}
// Check both sides of the last byte ID and a nonzero ID across upload slices.
{
  const panel=shape(9,60,false),tile=shape(60003,2,false);
  panel.checkIds=true;
  for(const n of [255,256,257,513]){
    const parts=Array(n).fill(panel);
    if(n===256||n===257)parts[n-1]=tile;
    upload(code,[parts]);
  }
}
// Exercise the full half-float domain, including signed zero, 10000,
// infinities and NaNs. Compare the upload to expanded Float32 colors.
{
  const g=shape(21846,.1,true),c=g.attributes.color.array;
  for(let i=0;i<c.length;i++)c[i]=i;
  const full=g.clone();
  full.setAttribute("color",new T.BufferAttribute(Float32Array.from(c,T.DataUtils.fromHalfFloat),3));
  assert.equal(upload(code,[[g]]).hash,upload(code,[[full]]).hash);
  const repeat=shape(78003,2,true),math=Object.create(Math);
  let roots=0;
  math.sqrt=x=>{roots++;return Math.sqrt(x);};
  const run=upload(code,[[repeat]],null,null,math);
  assert.equal(run.hash,upload(code,[[repeat]]).hash);
  console.log("color channels",repeat.attributes.color.array.length,"roots",roots);
  assert(roots<=new Set(repeat.attributes.color.array).size);
}
const sets=[[shape(5010,.1,false),shape(8004,.1,true)],[shape(78003,2,true),shape(9003,2,false)]];
const result=upload(code,sets);
console.log(result);
assert(result.yields>15);
assert.equal(result.hash,"93f1536db15d5ef5cf16dc3442590ff40cbe1136cbea5d52769d00d978cef226");
assert.equal(result.blocks,1);
assert(result.peak<=240000);
// A retained packed backup must be enough for the index, UV range pass
// and every vertex stream. Fail if the generator asks for a mutable array.
const cold=new WeakMap(),views=new Set(),packed=sets.map(group=>group.map(g=>g.clone()));
for(const g of packed.flat()){
  g.computeBoundingSphere();
  for(const a of [...Object.values(g.attributes),g.index]){
    cold.set(a,a.array);
    Object.defineProperty(a,"array",{get(){throw Error("forced a mutable vertex array");}});
  }
}
const borrowed=upload(code,packed,null,{
  peek:a=>cold.get(a),
  batchView(a){views.add(a);return cold.get(a);}
});
assert.equal(views.size,24);
assert.equal(borrowed.hash,result.hash);
assert.equal(borrowed.total,result.total);

// An index stream can exceed the upload slice before the first vertex
// attribute is read. Count actual reads between scheduler yields.
{
  const g=shape(78003,.1,false),other=shape(24,.1,false);
  const same=upload(code,[[g,other]]),only=upload(code,[[other]]);
  let count=0,peak=0;
  const src=g.index.array;
  g.index.array=new Proxy(src,{get(a,k){
    if(typeof k==="string"&&/^\d+$/.test(k))count++;
    return a[k];
  }});
  const sliced=upload(code,[[g,other]],()=>{peak=Math.max(peak,count);count=0;});
  assert.equal(sliced.hash,same.hash);
  console.log("index entries",src.length,"max reads between yields",peak);
  assert(peak>0&&peak<=8192);
  // Replace an index while paused. Its neighbours must still upload.
  for(const replace of [false,true]){
    let changed=false;
    const r=upload(code,[[g,other]],()=>{
      if(changed)return;
      changed=true;
      if(replace)g.setIndex(new T.BufferAttribute(src,1));
      else g.index.needsUpdate=true;
    });
    assert(changed);assert.equal(r.hash,only.hash);
  }
}
// A terrain tile with only some of a larger buffer can never supply the
// missing vertices on readback. Two material ranges together still can.
{
  const g=shape(18,.1,false);
  g.setIndex([17,4,12,17,4,11]);
  upload(code,[[g]],null,null,Math,group=>{
    const it=group.items[0];
    assert.equal(it.nv,4);assert(!it.use&&!it.ix);
    assert.equal(it.map,undefined,"a partial tile kept a useless vertex map");
    assert.deepEqual([...new Uint16Array(group.ib.data.buffer)],[0,1,2,0,1,3]);
    assert.equal(g.attributes.position.count,18);
    assert.deepEqual([...g.index.array],[17,4,12,17,4,11]);
  });
  upload(code,[[shape(18,.1,false)]],null,null,Math,group=>{
    const id=group.items.flatMap(it=>[...it.map]);
    assert.deepEqual(id,Array.from({length:18},(_,i)=>17-i));
  },group=>{
    const first=group.items[0];first.count=9;
    const second={...first,start:9};
    group.items.push(second);first.r.parts.push(second);
  });
}
// Replace a model after remapping, including a pause in the attribute upload.
// Its neighbours keep their offsets. The dead model must not pin the copies.
for(const wait of [0,2]){
  const g=shape(9903,.1,false),other=shape(12,.1,false);
  let it,steps=0;
  upload(code,[[g,other]],group=>{
    if(it||!group.out||steps++<wait)return;
    it=group.items[0];
    assert(it.ix?.length&&it.use?.length);
    it.r.o.geometry=new T.BufferGeometry();
  },null,Math,group=>{
    assert(it?.r.dead&&it.r.expired,"clean() must be able to retire the cancelled upload");
    assert(!it.ix&&!it.use&&!it.map,"a replacement kept its upload and readback arrays");
    const live=group.items[1];assert(!live.r.dead);
    assert.equal(live.vb,9903);assert.equal(live.ib,9903);
    assert.deepEqual([...live.map],Array.from({length:12},(_,i)=>11-i));
    assert.deepEqual([...new Uint16Array(group.ib.data.buffer,live.ib*2,12)],Array.from({length:12},(_,i)=>9903+i));
  });
}
// Counting one group of many small items must not repeatedly walk the
// entire group after each 16 items. Include a yield after every upload.
const row=shape(6,.1,false),many=Array(1024).fill(row);
const measured=upload(code,[many]);
console.log("items",many.length,"source checks",measured.checks,"writes",measured.writes);
assert(measured.checks>=many.length&&measured.checks<=4*many.length+measured.writes);
// The inverse mapping must outlive the next item, including a smaller
// consecutive range followed by another sparse range in the same table.
let cleared=0;
class RemapTable extends Int32Array{
  fill(value,start=0,end=this.length){cleared+=end-start;return super.fill(value,start,end);}
}
const remap=new Function("Int32Array","T","const API={_until:0};let MAPB=new Int32Array(0);"+code.slice(code.indexOf("let inverse="),code.indexOf("const uses="))+"return remap;")(RemapTable,T);
function piece(n,ix){
  const it={start:1,count:ix.length,r:{g:{index:{version:0}}}};
  assert(remap(it,Uint32Array.from([77,...ix,98]),n).next().done);
  assert.deepEqual(Array.from(it.ix,i=>it.use?it.use[i]:it.from+i),ix);
  assert.equal(it.nv,new Set(ix).size);return it;
}
const first=piece(83000,[75111,2,40006,75111,5,7,2]);
assert(first.map instanceof Uint32Array);
assert.equal(piece(12,[5,5,6,7,7,8]).map,5);
assert(piece(15,[2,9,2,7,9]).map instanceof Uint16Array);
assert.equal(piece(44,[]).nv,0);
assert.deepEqual(Array.from(first.map),[75111,2,40006,5,7]);
// Adjacent road tiles share the same large source. A stale forward
// slot can be in range and already claimed by a different vertex.
cleared=0;
const wide=piece(240103,[240102,320,441,2,240102,441]);
piece(240103,[441,240102,320,2,240102,441]);
piece(240103,[2,441,240102,320,441,240102]);
assert.deepEqual(Array.from(wide.map),[240102,320,441,2]);
assert.equal(cleared,0,"touch only the vertices referenced by each tile");
// The road strips already reference every vertex in first-use order.
{
  const stream=[0,1,2,2,1,3,3,4,0],ix=Uint16Array.from(stream);
  function run(a,n,count=a.length,start=0,usage=T.StaticDrawUsage){
    const it={start,count,r:{g:{index:{version:0,usage}}}};
    for(const unused of remap(it,a,n,()=>true)){}
    const q=it.ix.subarray(it.ix0||0,(it.ix0||0)+count);
    assert.deepEqual(Array.from(q,k=>it.use?it.use[k]:it.from+k),Array.from(a.subarray(start,start+count)));
    return it;
  }
  assert.equal(run(ix,5).ix,ix,"an ordered road strip needs no second index");
  assert.notEqual(run(ix,5,ix.length,0,T.DynamicDrawUsage).ix,ix);
  const large=new Uint16Array(300);large.set(stream,22);
  const sub=large.subarray(22,31);
  assert.notEqual(run(sub,5).ix.buffer,large.buffer);
  assert.notEqual(run(large,5,9,22).ix.buffer,large.buffer);
  const late=Uint16Array.from([0,1,2,2,1,3,5,4,0]);
  assert.notEqual(run(late,6).ix,late);
  const wide=Uint32Array.from([0,1,2,2,1,3,3,4,0]);
  assert(run(wide,5).ix instanceof Uint16Array);
  const many=Uint16Array.from({length:30003},(_,i)=>i%3000);
  const borrowed=run(many,3000);
  assert.equal(borrowed.ix,many);
  assert.equal(borrowed.nv,3000);
  const it={count:many.length,start:0,r:{g:{index:{version:0,usage:T.StaticDrawUsage}}}};
  const paused=remap(it,many,3000,()=>false);
  assert(!paused.next().done);assert(paused.next().done);
  assert(!it.ix,"discard a replaced source between slices");
}
// A shared ground tile should not monopolize the frame before the first
// buffer write. Force the clock over budget between all generator steps.
function budget(wrapped){
  const g=shape(30009,.08,false);
  if(wrapped)g.attributes.uv.array[g.attributes.uv.array.length-1]=1.2;
  g.computeBoundingSphere();
  let peak=0,reads=0,uv=0;
  for(const k of ["uv","position","color"]){
    const a=g.attributes[k];
    a.array=new Proxy(a.array,{get(target,id){
      if(typeof id==="string"&&/^\d+$/.test(id)){reads++;if(k==="uv")uv++;}
      const v=target[id];return typeof v==="function"&&id!=="constructor"?v.bind(target):v;
    }});
  }
  const r=upload(code,[[g,g,g]],()=>{peak=Math.max(peak,reads);reads=0;});
  console.log("wrapped",wrapped,"max source values",peak,"uv reads",uv);
  assert(peak<=30000);
  // Three uploads, one range check. Wrapped coordinates must stay floats.
  assert(uv<=g.attributes.uv.count*2*4);
  assert.equal(r.total,g.attributes.position.count*3*(wrapped?31:27));
}
budget(false);budget(true);
