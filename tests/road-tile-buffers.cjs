// node tests/road-tile-buffers.cjs
// Exercise the actual tile builder, including mixed paving and large index buffers.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const code=src.slice(src.indexOf("function* split(b,"),src.indexOf("// Extensions can build"));
function test(n,repeat,mixed=false){
  const root=new T.Group(),chunks=new Map(),road=new T.MeshBasicMaterial();
  let copies=0,colors=0,reads=0;
  let pending=0;
  class Point extends T.Vector3{
    fromArray(a,i){pending++;return super.fromArray(a,i);}
  }
  class Attr extends T.BufferAttribute{
    getX(i){reads++;return super.getX(i);}
  }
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
  `)({...T,Vector3:Point,BufferAttribute:Attr,Float16BufferAttribute:Half},root,chunks,Index,road,road);
  const b={p:[],n:[],u:[],i:[],c:[]};
  for(let i=0;i<n;i+=3){
    const z=i/n;
    if(n>65535)b.p.push(-8,.1,z,-7,15*z,z,-8,-.55,z+1);
    else b.p.push(0,0,z,1,0,z,0,0,z+1);
    b.i.push(i,i+1,i+2);b.u.push(0,0,1,0,0,1);
    for(let v=0;v<3;v++){b.n.push(0,1,0);b.c.push(.625,1.25,.5);}
  }
  if(repeat)for(let i=0;i<22000;i++)b.i.push(0,1,2);
  if(mixed){b.p.push(1,0,1);b.u.push(1,1);b.n.push(0,1,0);b.c.push(.625,1.25,.5);b.i.push(1,3,2);}
  let yields=0;
  for(const _ of body(b,road,"test",mixed)){
    assert(pending<=2048,"yield while fitting a large tile");
    pending=0;yields++;
  }
  assert(pending<=2048);
  assert.equal(chunks.size,1);
  const g=root.children[0].children[0].geometry,c=g.attributes.color;
  const expected=new T.BufferGeometry();
  expected.setAttribute("position",new T.BufferAttribute(g.attributes.position.array,3));
  expected.computeBoundingSphere();
  assert(g.boundingSphere.equals(expected.boundingSphere),"same centre and radius from rounded positions");
  assert.equal(reads,0,"no uninterrupted bounding sphere scan via attribute accessors");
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
// Vertices 0 and 1 are shared by two tiles and two paving styles.
// A tile-local number must never refer to an earlier tile or style.
{
  const root=new T.Group(),chunks=new Map(),mat=new T.MeshBasicMaterial();
  const p=[320,0,0, 320,0,1, 319,0,0, 321,0,0, 319,.4,2];
  let tables=0,tableBytes=0,pending;
  class Tiles extends Map{
    constructor(){super();pending=this;}
  }
  const watch=Type=>class extends Type{
    constructor(n){super(n);if(n===p.length/3){tables++;tableBytes+=this.byteLength;}}
  };
  const build=new Function("T","root","chunks","mSwk","mAsp","Uint32Array","Uint16Array","Map",`
    const CHUNK=320,nearCamera=()=>true,G={},AU=1,PAVE={pave:(x,z)=>z>.7?2:0};
    ${code}
    return split;
  `)(T,root,chunks,mat,mat,watch(Uint32Array),watch(Uint16Array),Tiles);
  const b={p,i:[0,1,2,0,1,4,1,0,3,0,1,2],n:p.map(()=>0),c:p.map(()=>1),u:Array(10).fill(.25)};
  let nextTile=false;
  for(const part of build(b,mat,"sidewalk",true)){
    if(chunks.has("0,0")){
      nextTile=true;
      assert(!pending.get(0)?.styles?.length,"completed tile keeps its triangle lists");
    }
  }
  assert(nextTile);
  assert(!pending.get(1)?.styles?.length,"final tile keeps its triangle lists");
  const west=chunks.get("0,0").children[0].geometry,east=chunks.get("1,0").children[0].geometry;
  const positions=ids=>new Float32Array(ids.flatMap(i=>p.slice(i*3,i*3+3)));
  assert.deepEqual(west.attributes.position.array,positions([0,1,2,0,1,4]));
  assert.deepEqual(east.attributes.position.array,positions([1,0,3]));
  assert.deepEqual([...west.index.array],[0,1,2,0,1,2,3,4,5]);
  assert.deepEqual([...east.index.array],[0,1,2]);
  assert.deepEqual([...west.attributes.gwLane.array].filter((v,i)=>i%3===1),[0,0,0,128,128,128]);
  assert(tables<=1,"at most one full-size vertex lookup table, got "+tables);
  assert.equal(tableBytes,2*p.length/3,"dense lookup only stores tile-local slot numbers");
}
// Paint, kerb and gutter all start at vertex zero. Pack them in that order,
// without ever extending a builder with another stream's indices or attributes.
{
  const root=new T.Group(),chunks=new Map(),mat=new T.MeshBasicMaterial();
  const blank=()=>({p:[],n:[],u:[],c:[],i:[]});
  const strip=(x,z)=>({
    p:[x,0,z,x+1,0,z,x,0,z+1],n:[0,1,0,0,1,0,0,1,0],
    u:[0,0,.5,0,0,.5],c:Array(9).fill(.5),i:[0,1,2,0,2,1]
  });
  const pack=src.slice(src.indexOf("function dropBuilder("),src.indexOf("add(DEC,mDec,"));
  const build=new Function("T","root","chunks","mMrk","blank",`
    const CHUNK=320,nearCamera=()=>true,G={},AU=.5,PAVE=null,Z0=0;
    const ASP=blank(),BRICK=blank(),SWK=blank(),mAsp=mMrk,mSwk=mMrk;
    ${code}
    return function*(MRK,CRB,EDGE){${pack}};
  `)(T,root,chunks,mat,blank);
  const rows=[strip(1,2),strip(3,4),strip(5,6)];
  const limits=rows.map(b=>Object.fromEntries(Object.entries(b).map(([key,a])=>[key,a.length])));
  for(const step of build(...rows))for(const [i,b] of rows.entries()){
    for(const key in limits[i])assert(b[key].length<=limits[i][key],"copied road stream: "+key);
  }
  for(const [i,b] of rows.entries())for(const key in limits[i])assert.equal(b[key].length,0,key);
  const tile=chunks.get("0,0");
  assert.equal(tile.children.length,1);
  const obj=tile.children[0],a=obj.geometry.attributes;
  assert.equal(obj.renderOrder,1);
  assert(!a.gwLane);
  assert.deepEqual([...obj.geometry.index.array],[0,1,2,0,2,1,3,4,5,3,5,4,6,7,8,6,8,7]);
  assert.deepEqual([...a.position.array], [strip(1,2),strip(3,4),strip(5,6)].flatMap(q=>q.p));
  assert.deepEqual([...a.uv.array],[.5,2,1,2,.5,2.5,1.5,3,2,3,0,.5,2.5,4,3,4,0,.5]);
  const grey=new T.Color("#cfccc4");
  assert.equal(a.color.getX(0),.5);
  for(const j of [3,6])assert.equal(a.color.array[j*3],T.DataUtils.toHalfFloat(.5*grey.r));
}
// Keep the original order within each style without sorting a full tile
// between yields. A surveyed asphalt patch still changes material.
{
  const root=new T.Group(),chunks=new Map(),mSwk=new T.MeshBasicMaterial(),mAsp=new T.MeshBasicMaterial();
  const ctx={T,root,chunks,mSwk,mAsp,sorts:0};
  const build=require("node:vm").runInNewContext(`
    const sort=Array.prototype.sort;
    Array.prototype.sort=function(...a){
      if(this.length>1000)sorts++;return sort.apply(this,a);
    };
    const CHUNK=320,nearCamera=()=>true,G={},AU=.5,PAVE={pave:x=>[3,0,2,3,6][Math.floor(x)%5]};
    ${code}
    split;`,ctx);
  const b={p:[],i:[],n:[],u:[],c:[]},byStyle=[[],[],[],[]],asphalt=[];
  for(let i=0;i<2400;i++){
    const x=i%10,z=Math.floor(i/10),j=i*3;
    b.p.push(x,0,z,x+.5,0,z,x,0,z+.5);
    b.i.push(j,j+1,j+2);
    b.u.push(0,0,1,0,0,1);b.n.push(0,1,0,0,1,0,0,1,0);b.c.push(1,1,1,1,1,1,1,1,1);
    const k=[3,0,2,3,6][x%5];
    if(k===6)asphalt.push(x,z);
    else byStyle[k].push(x,z,k*64);
  }
  for(const step of build(b,mSwk,"sidewalk",true)){}
  const both=chunks.get("0,0").children;
  assert.equal(both.length,2);
  for(const o of both){
    const a=o.geometry.attributes,got=[];
    for(let i=0;i<a.position.count;i+=3){
      const x=a.position.getX(i),z=a.position.getZ(i);
      got.push(x,z);
      if(o.material===mSwk)got.push(a.gwLane.getY(i));
      else {assert.equal(a.uv.getX(i),x*.5);assert.equal(a.uv.getY(i),z*.5);}
    }
    assert.deepEqual(got,o.material===mSwk?byStyle.flat():asphalt);
  }
  assert.equal(ctx.sorts,0,"no uninterrupted sort of an entire pavement tile");
}
const results=[test(3,false,true),test(65535,false),test(65538,false),test(3,true)];
console.log(results);
for(const q of results){
  assert.equal(q.colors,0,"redundant colour input");
  if(!q.repeat)assert.equal(q.copies,0,"repacking a known index width");
}
