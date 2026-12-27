// node tests/natsci-pack.cjs
// The science district has flat, distant glass at the end of each index.
// Keep the first material contiguous and UV1 precise across 16-bit boundaries.
"use strict";
const T=require("../three.min.js"),assert=require("node:assert/strict"),fs=require("node:fs");
const w={THREE:T};
new Function("window",fs.readFileSync(require.resolve("../facade-opening.js"),"utf8"))(w);
const source=fs.readFileSync(require.resolve("../zone-natsci.js"),"utf8");
const from=source.indexOf("function* toGeo("),end=source.indexOf("function pip(",from);
assert(from>0&&end>from);
const pack=new Function("FacadeOpening",source.slice(from,end)+"return toGeo;")(w.FacadeOpening);
function build(n,off){
  const a={p:[],n:[],u:[],u1:[],c:[],indices:[]};
  for(let i=0;i<n;i++){
    a.p.push(i%8,Math.floor(i/8),off);
    a.n.push(.6,-.8,0);
    a.u.push(.125,.84);a.u1.push(1743.345,.15);
    a.c.push(.67,.19,1.24);a.indices.push(i);
  }
  return a;
}
for(const [shell,glass] of [[3,0],[6000,60],[65532,3],[65535,3]]){
  const a=build(shell,1);if(glass)a.flat=build(glass,2);
  const work=pack(a);let r,slices=0;
  do {r=work.next();slices++;}while(!r.done);
  const g=r.value,all=shell+glass;
  assert.equal(g.groups.length,0);
  assert.equal(g.index.count,all);
  assert.equal(g.index.array.BYTES_PER_ELEMENT,all>65535?4:2);
  assert(g.index.array.every((x,i)=>x===i));
  assert(!a.p&&!a.indices&&!a.flat);
  if(all>4096)assert(slices>=4);
  const {position,normal,uv,uv1,color}=g.attributes;
  assert.equal(position.getZ(shell-1),1);
  if(glass)assert.equal(position.getZ(shell),2);
  assert.equal(normal.array[3*(all-1)],Math.round(.6*127));
  assert.equal(uv.array[2*(all-1)+1],Math.round(.84*65535));
  assert.equal(uv1.getX(all-1),Math.fround(1743.345));
  assert(color.isFloat16BufferAttribute&&color.getZ(all-1)>1.23);
  assert(normal.normalized&&uv.normalized);
}
console.log("PASS: science windows, night UVs, packed colors, sliced conversion and 16/32-bit indices");
