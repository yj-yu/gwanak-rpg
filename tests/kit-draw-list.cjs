// node tests/kit-draw-list.cjs
// Both shadow and main look up instance ids in the integer table. Multi-draw
// reads the draw offsets there too. Replay only the uploaded texels.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib"),T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const roof=z.gunzipSync(fs.readFileSync(require.resolve("../kit/roof-more.kit.gz")));
async function test(shift){
  const width=1<<shift,props=new WeakMap(),uploads=[];
  let bound;
  const gl={isContextLost:()=>false,getExtension:()=>null,pixelStorei(){},
    texSubImage2D(target,level,x,y,w,h,fmt,type,data,offset){
      assert.equal(x+y+offset,0);
      assert(w>0&&h>0&&w<=width&&w*h<=bound.length);
      assert(w===width||h===1);
      uploads.push(w*h);bound.set(data.subarray(0,w*h));
    }};
  const renderer={capabilities:{isWebGL2:true},domElement:new EventTarget(),getContext:()=>gl,
    state:{activeTexture(){},bindTexture(_,t){bound=t;}},
    properties:{get(t){if(!props.has(t))props.set(t,{});return props.get(t);}}};
  const camera=new T.PerspectiveCamera(65,1,.1,300),world={THREE:T,MemDiet:{tableShift:shift},__g:{renderer,camera,scene:new T.Scene()}};
  const noop=()=>{};
  new Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",code)(
    world,{href:"https://local.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,
    async()=>({ok:true,arrayBuffer:async()=>roof.buffer.slice(roof.byteOffset,roof.byteOffset+roof.byteLength)}));
  const f=await world.Kit.load("roof-more");
  camera.updateMatrixWorld();
  for(const o of [f.main,f.shade])assert.equal(o.u.value.image.height,2,"initial outdoor draw table");
  const stage=world.Kit.stage(renderer,new T.Scene(),{low:true}),room=await stage.load(f.name);
  const propsInRoom=stage.batch(f.name),part=room.parts[0].id;
  for(const o of [room.main,room.shade]){
    assert.equal(o.u.value.image.width,width);
    assert.equal(o.u.value.image.height,1,"a small room only needs one row");
  }
  // Three texels per object. A transform that crosses the end of a row
  // must grow the table before either pass reads it.
  const first=room.uI.value,n=Math.floor(width/3);
  assert.equal(first.image.height,1,"initial room transform table");
  assert.equal(room.cap,n);
  assert.equal(f.uI.value.image.height,Math.ceil(3*256/width));
  let retired=0;
  first.addEventListener("dispose",()=>retired++);
  for(let i=0;i<n;i++)propsInRoom.put(part,0,0,-8,{far:100});
  assert.equal(room.uI.value,first);
  const old=first.image.data.slice(0,n*12);
  propsInRoom.put(part,0,0,-8,{far:100});
  assert.equal(retired,1);
  assert.equal(room.uI.value.image.height,2);
  assert.deepEqual(room.rows.subarray(0,n*12),old);
  for(let i=n+1;i<=width;i++)propsInRoom.put(part,0,0,-8,{far:100});
  assert.equal(room.uI.value.image.data,room.rows);
  assert.equal(room.rows.length,4*width*4);
  assert.equal(room.part.length,room.cap);
  assert.equal(retired,1);
  for(const o of [room.main,room.shade]){
    const before=o.u.value;
    let disposed=0;
    before.addEventListener("dispose",()=>disposed++);
    room.list(renderer,camera,o,o===room.shade);
    assert.equal(disposed,1);
    const t=o.u.value,words=resident(t);
    assert.equal(o.inst,width+1);
    assert.equal(t.image.height,2);
    assert.equal(o.size,words.length);
    assert.deepEqual([...words.subarray(words[0],words[0]+o.inst)],Array.from({length:width+1},(_,i)=>i));
  }
  stage.dispose();
  const b=world.Kit.batch(f.name);
  const count=width*5+7;
  for(let i=0;i<count;i++)b.put(f.parts[i%f.parts.length].id,0,0,-8,{far:100});
  // Simulate the first upload, texture replacement and restoration by Three.
  function resident(t){
    const p=renderer.properties.get(t);
    if(!p.__webglTexture||p.__version!==t.version){
      p.__webglTexture=t.image.data.slice();p.__version=t.version;
    }
    return p.__webglTexture;
  }
  function check(o,n,full=false,first=0){
    f.list(renderer,camera,o,o===f.shade);
    const tex=resident(o.u.value);
    assert.equal(o.inst,n);
    assert.equal(o.arr.s.length,f.parts.length*3,"reserve one entry per possible part and level");
    assert.equal(o.bases===o.u.value.image.data,true,"the same offsets feed both draw paths");
    const seen=[];
    let tris=0,clear=0;
    for(let d=0;d<o.draws;d++){
      const a=o.arr,part=f.parts[f.part[tex[tex[d]]]];
      const lod=part.lods.find(l=>l[0]*f.bytes===a.s[d]&&l[1]===a.c[d]);
      assert.ok(lod,"draw offset, type and count must refer to the same part");
      assert.equal(a.cs[d],(lod[0]+lod[1])*f.bytes);
      assert.equal(a.cc[d],lod[4]||0);
      tris+=lod[1]/3*a.n[d];clear+=a.cc[d]/3*a.n[d];
      assert.equal(tex[d],o.bases[d]);
      assert(tex[d]>=o.draws);
      for(let j=0;j<o.arr.n[d];j++)seen.push(tex[tex[d]+j]);
    }
    assert.equal(o.tris,tris);assert.equal(o.clear,clear);
    assert.equal(seen.length,n);
    assert.deepEqual(seen.sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i+first));
    const words=uploads.splice(0);
    if(!n||full)assert.deepEqual(words,[]);
    else{
      const used=n+Math.min(n,f.parts.length*3);
      const limit=used<=width?used:Math.ceil(used/width)*width;
      assert.equal(words.length,1);assert(words[0]<=limit,words+" texels for "+n+" instances");
    }
    f.list(renderer,camera,o,o===f.shade);
    assert.deepEqual(uploads,[],"reused view");
  }
  for(const n of [1,3,0,4,width-f.parts.length*3,width,count,2,0,7]){
    for(let i=0;i<count;i++)b.hide(i,i>=n);
    for(const o of [f.main,f.shade])check(o,n,n===1||n===count);
  }
  for(const o of [f.main,f.shade]){
    props.delete(o.u.value);f.stamp++;check(o,7,true);
    // A new view must recompute the draw ranges but all table words
    // used by the shader still match the restored texture.
    const version=o.u.value.version;
    camera.position.x+=2;
    camera.updateMatrixWorld();
    check(o,7,true);
    assert.equal(o.pos.x,camera.position.x);
    f.stamp++;check(o,7,true);
    assert.equal(o.u.value.version,version,"no full upload for a matching table");
    // Keep the same number of instances but change the ids, then
    // restore them. An unchanged count alone cannot justify skipping.
    b.hide(0);b.hide(7,false);
    check(o,7,false,1);
    b.hide(7);b.hide(0,false);
    check(o,7);
    // Also test replacement of a texture with identical contents.
    const t=o.u.value;
    t.needsUpdate=true;
    f.stamp++;check(o,7,true);
    assert.equal(props.get(t).__version,t.version);
  }
  // Low quality never selects level zero on the main pass. Keep the
  // reference thresholds here so the draw choices are checked separately.
  const limits=f.lim;
  let near=0;
  f.lim=new Proxy(limits,{get(a,k){
    if(k%3===0)near++;
    return a[k];
  }});
  for(const low of [true,false]){
    f.low=low;
    for(const z of [-1,12,50]){
      camera.position.set(0,0,z);camera.updateMatrixWorld();
      const o=f.main;f.stamp++;near=0;f.list(renderer,camera,o,false);
      const A=o.u.value.image.data,B=f.ball,scale=camera.projectionMatrix.elements[5]/1.732*(low?.72:1.15);
      assert(o.inst>0);
      for(let d=0;d<o.draws;d++)for(let j=0;j<o.arr.n[d];j++){
        const i=A[A[d]+j],p=f.parts[f.part[i]],k=4*i,l=3*i;
        const dist=Math.hypot(B[k],B[k+1],B[k+2]-z);
        const level=dist<limits[l]*scale?0:dist<limits[l+1]*scale?1:2;
        const L=p.lods[Math.min(p.lods.length-1,Math.max(low?1:0,level))];
        assert.equal(o.arr.s[d],L[0]*f.bytes);
        assert.equal(o.arr.c[d],L[1]);
      }
      if(low)assert.equal(near,0,"no full-detail threshold reads in low mode");
      else assert(near>0);
    }
  }
  console.log("PASS kit draw offsets and partial uploads",width);
}
(async()=>{for(const shift of [8,9,10])await test(shift);})().catch(e=>{console.error(e);process.exitCode=1;});
