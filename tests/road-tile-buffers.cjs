// node tests/road-tile-buffers.cjs
// Exercise the actual tile builder, including mixed paving and large index buffers.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const code=src.slice(src.indexOf("function* split(b,"),src.indexOf("// Extensions can build"));
function test(n,repeat,mixed=false){
  const root=new T.Group(),chunks=new Map(),road=new T.MeshBasicMaterial();
  let copies=0,colors=0;
  class Half extends T.Float16BufferAttribute{
    constructor(a,size){super(a,size);if(ArrayBuffer.isView(a))colors+=a.byteLength;}
  }
  class Index extends Uint16Array{
    constructor(a){super(a);if(ArrayBuffer.isView(a))copies+=a.byteLength;}
  }
  const body=new Function("T","root","chunks","Uint16Array","mAsp","mSwk",`
    const CHUNK=320,nearCamera=()=>true,G={},AU=1,PAVE={pave:x=>x<.4?1:2};
    ${code}
    return split;
  `)({...T,Float16BufferAttribute:Half},root,chunks,Index,road,road);
  const b={p:[],n:[],u:[],i:[],c:[]};
  for(let i=0;i<n;i+=3){
    const z=i/n;
    b.p.push(0,0,z,1,0,z,0,0,z+1);
    b.i.push(i,i+1,i+2);b.u.push(0,0,1,0,0,1);
    for(let v=0;v<3;v++){b.n.push(0,1,0);b.c.push(.625,1.25,.5);}
  }
  if(repeat)for(let i=0;i<22000;i++)b.i.push(0,1,2);
  if(mixed){b.p.push(1,0,1);b.u.push(1,1);b.n.push(0,1,0);b.c.push(.625,1.25,.5);b.i.push(1,3,2);}
  let yields=0;
  for(const _ of body(b,road,"test",mixed))yields++;
  assert.equal(chunks.size,1);
  const g=root.children[0].children[0].geometry,c=g.attributes.color;
  assert(c.isFloat16BufferAttribute);
  assert.equal(c.getX(0),.625);assert.equal(c.getY(c.count-1),1.25);
  assert.equal(g.index.count,b.i.length);
  assert.equal(g.index.array.BYTES_PER_ELEMENT,n>65535?4:2);
  assert.equal(c.count,mixed?6:n);
  assert.equal(g.index.getX(n-1),n-1);
  if(repeat)assert.equal(g.index.getX(g.index.count-1),2);
  if(mixed)assert.deepEqual(Array.from(g.attributes.gwLane.array).filter((_,i)=>i%3===1),[64,64,64,128,128,128]);
  if(n>65535)assert(yields>40);
  return {n,repeat,mixed,copies,colors};
}
const results=[test(3,false,true),test(65535,false),test(65538,false),test(3,true)];
console.log(results);
for(const q of results){
  assert.equal(q.colors,0,"redundant colour input");
  if(!q.repeat)assert.equal(q.copies,0,"repacking a known index width");
}
