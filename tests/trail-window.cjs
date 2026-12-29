// node tests/trail-window.cjs
// Match the original 64 metre cell order, including caps, seasonal changes and deferred draws.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js");
const src=require("node:fs").readFileSync(require.resolve("../nature-kit.js"),"utf8");
const i=src.indexOf("K.cellInstancer="),j=src.indexOf("K.mat=",i);
assert(i>0&&j>i);
const create=Function("T","const K={};"+src.slice(i,j)+"return K.cellInstancer;")(T);
const geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
let samples=0,full=0,bytes=0,turns=0,same=0,copies=0;
for(const colors of [true,false])for(const cap of [23,800,2000]){
  const im=new T.InstancedMesh(geo,mat,cap);
  if(colors)im.setColorAt(0,new T.Color());
  im.count=0;
  const items=[],cells=new Map(),rad=170;
  for(let z=-8;z<=8;z++)for(let x=-11;x<=11;x++)for(let k=0;k<5;k++){
    const sx=x*64+4*k,sz=z*64+9,c=[.1*k,x-.3,z+.2],m=new T.Matrix4().makeTranslation(sx,k,sz);
    const it={x:sx,z:sz,c,m:Float32Array.from(m.elements)};
    items.push(it);const key=x+","+z;
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(it);
  }
  const inst=create(im,items,rad),attrs=[im.instanceMatrix,im.instanceColor].filter(Boolean);
  const gpu=attrs.map(()=>({v:-1})),MA=im.instanceMatrix.array,copy=MA.set;
  MA.set=function(...args){copies++;return copy.apply(this,args);};
  let lx=1e9,lz=1e9;
  function step(x,z,draw=true,force=false){
    const due=force||Math.hypot(x-lx,z-lz)>=12;
    assert.equal(inst.fill(x,z,force),due);
    if(due){lx=x;lz=z;turns++;}
    const distances=[];
    for(const [key,a] of cells){
      const [u,v]=key.split(",").map(Number),d=(u*64+32-lx)**2+(v*64+32-lz)**2;
      if(d<=(rad+64*.71)**2)distances.push({d,a});
    }
    const ordered=distances.sort((p,q)=>p.d-q.d).flatMap(o=>o.a).slice(0,cap);
    assert.equal(im.count,ordered.length);assert.equal(inst.st.shown,ordered.length);
    for(let k=0;k<attrs.length;k++){
      const a=attrs[k],g=gpu[k];
      if(due)full+=a.array.byteLength;
      assert(a.updateRanges.length<=1,"bounded when out of view");
      if(!draw)continue;
      if(g.v<0)g.data=a.array.slice();
      else if(g.v!==a.version){
        const r=a.updateRanges[0]||{start:0,count:a.array.length};
        assert(r.count>0&&r.start+r.count<=a.array.length);
        g.data.set(a.array.subarray(r.start,r.start+r.count),r.start);
        a.clearUpdateRanges();bytes+=r.count*4;
      }else if(due)same++;
      g.v=a.version;
      for(let n=0;n<ordered.length;n++){
        const ref=k?ordered[n].c:ordered[n].m;
        for(let t=0;t<ref.length;t++)assert.equal(g.data[n*a.itemSize+t],Math.fround(ref[t]));
      }
      samples+=ordered.length*a.itemSize;
    }
  }
  step(-2000,0);step(-1987,0);step(-1975,0);
  for(let i=0;i<170;i++)step(i*13-1040,Math.floor(i/6)*11,i%8<4);
  step(32,32,false);step(-32,32,false);step(-32,34);
  inst.recolor(it=>{it.c[0]+=.25;});lx=1e9;step(-32,34);
  for(const it of items)it.m[13]+=5;
  step(-32,34,true,true);step(32,32);step(4000,0);step(4012,0);step(32,32);
}
console.log({turns,samples,copies,same,bytes,full});
assert(same>60&&bytes<full/4,"do not resubmit equal or unused trail cells");
