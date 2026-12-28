// node tests/dressing-solid.cjs
// Compare packed attributes with the original two-stage float32 -> byte conversion.
// A hidden roof must survive replacement of the visible geometry without pinning it.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const SC="),b=src.indexOf("\n/*",src.indexOf("function mergeSolid("));
assert(a>0&&b>a);
const {Bag,mergeSolid,addSolid,solid}=new Function("T",`
  const root=new T.Group(),window={},LOW=true,mSolid=new T.MeshBasicMaterial(),
    mSolidDepth=null,cnt=()=>{},Q={solid:450},_c=new T.Color();
  ${src.slice(a,b)}
  return {Bag,mergeSolid,addSolid,solid};
`)(T);
const specs=[
  ["p","position",Float32Array,v=>v],["d","aD",Float32Array,v=>v],
  ["n","normal",Int8Array,v=>Math.round(v*127)],
  ["c","color",Uint8Array,v=>Math.min(255,Math.round(v*255))]
];
// A clipped roof triangle must send three vertices with the original UVs.
{
  const t=new Bag(),a=[0,0,0],b=[0,0,2],c=[2,0,2],d=[2,0,0];
  const counts={};
  for(const key of ["p","n","c","d"]){
    counts[key]=0;
    t[key].push=function(...v){counts[key]+=v.length;return Array.prototype.push.apply(this,v);};
  }
  t.tri(a,b,c,0xffffff,15,[0,0],[0,1],[1,1]);
  assert.deepEqual(counts,{p:9,n:3,c:3,d:9},"unused second triangle");
  assert.deepEqual(t.d.slice(),[0,0,15,0,1,15,1,1,15]);
  assert.deepEqual(t.p.slice(),[...a,...b,...c]);
  assert(t.n.every((v,i)=>v===(i%3===1?1:0)));
  t.quad(a,b,c,d,0xffffff,3);
  assert.deepEqual(counts,{p:21,n:6,c:6,d:21},"duplicate quad corners");
  assert.deepEqual(t.p.slice(9),[...a,...b,...c,...d]);
  assert.equal(t.size,3);
  t.tri(a,a,a,0xffffff);
  assert(t.pack().n.slice(-9).every(n=>n===0));
  assert.deepEqual(t.d.slice(-9),[0,0,-1,0,0,-1,0,0,-1]);
}
// Compare the final culling sphere, including empty and one-point cells.
function checkBounds(g){
  const sphere=g.boundingSphere.clone();
  g.computeBoundingSphere();
  assert.deepEqual(sphere,g.boundingSphere);
}
{
  const part=new Bag();
  for(let i=0;i<4096;i++){
    const x=100*Math.sin(i*1.31),y=i/71,z=-800+19*Math.cos(i*.35);
    part.tri([x,y,z],[x+1,y-3,z],[x-.9,y,z-.7],0xffffff);
  }
  const s={chunks:[part.pack()]};
  const attr=T.BufferAttribute.prototype,get=attr.getX;
  let reads=0;
  try{
    attr.getX=function(i){reads++;return get.call(this,i);};
    mergeSolid(s);
  }finally{attr.getX=get;}
  checkBounds(s.mesh.geometry);
  assert.equal(reads,0,"repeated accessor reads for newly assembled positions");
  const point=new Bag(),v=[-1.7,3.8,628.75];
  point.tri(v,v,v,0x445566);
  const p={chunks:[point.pack()]};mergeSolid(p);checkBounds(p.mesh.geometry);
}
const ref=[];
function add(i){
  const bag=new Bag(),x=i*1.1;
  bag.quad([x,1,2],[x+.37,5.3,4],[5,7,2.035],[3.5,6,8],0xa898f2,i,
    [0,0],[.1,0],[.1,.5],[0,.5]);
  for(let j=0;j<i;j++)bag.tri([i,2,j],[j,2,3],[1.17,5,1],0x563218);
  // Values on either side of half steps change if rounding happens before float32.
  assert.equal(bag.n.length,3*(i+1));assert.equal(bag.c.length,bag.n.length);
  for(let k=0;k<bag.n.length;k++){bag.n[k]=(i+k+.5-1e-9)/127;bag.c[k]=(i-k+25.5-1e-9)/255;}
  if(i===3){bag.c[11]=1.15;bag.n[10]=-.68;}
  addSolid(1,1,bag,{id:i});
  // Compare with the expanded streams that Three.js receives.
  const expand=a=>{
    const out=[];
    for(let j=0;j<=i;j++)for(let p=0;p<(j?3:4);p++)out.push(...a.slice(j*3,j*3+3));
    return out;
  };
  ref.push({p:bag.p,d:bag.d,n:expand(bag.n),c:expand(bag.c)});
}
let merges=0,disposals=0;
function check(...hidden){
  const s=solid.values().next().value;
  s.chunks.forEach((c,i)=>{c.gone=hidden.includes(i);});
  const old=s.mesh?.geometry;
  if(old)old.addEventListener("dispose",()=>disposals++);
  mergeSolid(s);
  assert.equal(disposals,merges++);
  const g=s.mesh.geometry;checkBounds(g);
  const order=[];
  let v=0;
  for(let i=0;i<ref.length;i++)if(!hidden.includes(i)){
    order.push(v,v+1,v+2,v,v+2,v+3);v+=4;
    for(let j=0;j<i;j++){order.push(v,v+1,v+2);v+=3;}
  }
  assert.equal(g.attributes.position.count,v);
  assert.deepEqual(g.index.array,Uint16Array.from(order));
  const arrays=new Set();
  let bytes=0;
  for(const [key,name,Type,pack] of specs){
    const visible=[];
    for(const [i,c] of s.chunks.entries()){
      const values=Type.from(Float32Array.from(ref[i][key]),pack);
      bytes+=values.byteLength;
      if(!c.gone)visible.push(...values);
      arrays.add(c[key].buffer);
      if(c.gone)assert.equal(c[key].byteLength,c[key].buffer.byteLength,"hidden part retains a merged cell");
    }
    const att=g.getAttribute(name);
    assert.equal(att.normalized,Type!==Float32Array);
    assert.deepEqual(att.array,Type.from(visible),name);
    arrays.add(att.array.buffer);
  }
  assert.equal([...arrays].reduce((n,b)=>n+b.byteLength,0),bytes,"one backing store per part");
}
add(0);check();add(1);add(2);check();check(1);add(3);check(0,1);
check(0,2,3);check(0,1,2,3);check();
for(let i=0;i<16;i++)check(...[0,1,2,3].filter(k=>i&(1<<k)));
check();
// Cases on either side of the 16-bit vertex-id limit, with a roof in
// between two walls. Hiding one leaf must renumber the following ones.
{
  const q=new Bag(),a=[0,0,0],b=[1,0,0],c=[1,0,1],d=[0,0,1];
  for(let i=0;i<8192;i++)q.quad(a,b,c,d,0xffffff,2);
  const roof=new Bag();roof.tri(a,b,c,0x777777);
  const cell={chunks:[q.pack(),roof.pack(),q.pack()]};
  for(const hidden of [false,true,false]){
    cell.chunks[0].gone=hidden;
    mergeSolid(cell);
    const g=cell.mesh.geometry,n=hidden?32771:65539;
    checkBounds(g);
    assert.equal(g.index.array.BYTES_PER_ELEMENT,hidden?2:4);
    assert.equal(g.index.array.at(-1),n-1);
    assert.equal(g.attributes.position.count,n);
    assert.equal(g.index.count,(hidden?1:2)*8192*6+3);
    const bytes=Object.values(g.attributes).reduce((v,a)=>v+a.array.byteLength,0)+g.index.array.byteLength;
    assert(bytes<g.index.count*30*.81,"indexed faces must save space even with 32-bit indices");
  }
}
console.log("PASS",merges,"cell rebuilds, packed attributes, hide, show and disposal");
