// node tests/mountain-cells.cjs
// Compare all 32 m cells with the original triangle order in the survey.
// The campus cutout, shared bin edges and a future 16-bit overflow are covered.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib");
const source=fs.readFileSync(require.resolve("../mountain-terrain.js"),"utf8");
const a=source.indexOf("const binSize ="),b=source.indexOf("  async function loadCover");
assert(a>0&&b>a);
const run=Function("input","synthetic",source.slice(a,b)+`
  if(synthetic)unpackTerrain=()=>synthetic;
  decode(input);
  const first=typeof bucketBase==="undefined"?null:bucketBase;
  return {indices,positions,heightAt,drapePolygon,binSize,binCols,binRows,bounds,
          off:bucketOffsets,faces:bucketFaces,first};
`);
let bytes=0,expected=0;
for(const suffix of ["-v3",""]){
  const raw=z.gunzipSync(fs.readFileSync(require.resolve("../terrain/gwanak-mountain"+suffix+".bin.gz")));
  const s=run(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
  const {indices:I,positions:P,binCols:W,binRows:H,bounds:[x0,z0],off,faces,first}=s;
  const cell=(p,n)=>Math.min(n-1,Math.max(0,Math.floor(p/32)));
  assert.equal(s.binSize,32);
  const at=off.slice(0,-1);
  assert.equal(at.length,W*H);assert.equal(off[0],0);assert.equal(off[at.length],faces.length);
  for(let k=0;k<I.length;k+=3){
    const x=I[k]*3,y=I[k+1]*3,t=I[k+2]*3;
    const i0=cell(Math.min(P[x],P[y],P[t])-x0,W),i1=cell(Math.max(P[x],P[y],P[t])-x0,W);
    const j0=cell(Math.min(P[x+2],P[y+2],P[t+2])-z0,H),j1=cell(Math.max(P[x+2],P[y+2],P[t+2])-z0,H);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const c=j*W+i,ref=faces[at[c]++];
      assert.equal(first?3*(first[c]+ref):ref,k);
    }
  }
  assert.deepEqual(at,off.subarray(1));
  assert(Number.isNaN(s.heightAt(x0-1,z0)));
  bytes=off.byteLength+faces.byteLength+(first?.byteLength||0);
  expected=off.byteLength+faces.length*2+W*H*4;
  console.log("mountain",suffix||"legacy",W*H,faces.length,bytes);
}
assert.equal(bytes,expected,"use two-byte offsets on the campus map");

for(const span of [65535,65536]){
  // Two triangles in a single cell are far apart in the input stream.
  // The intervening faces occupy another cell. Keep a third cell empty.
  const positions=Float32Array.from([1,41,1, 5,41,1, 1,41,5, 9,43,9, 14,43,9, 9,43,14, 70,52,2]);
  const indices=new Uint32Array((span+1)*3).fill(6);
  indices.set([0,1,2]);indices.set([3,4,5],span*3);
  const s=run(null,{indices,positions,bounds:[0,0,96,32]});
  assert.equal(s.faces.BYTES_PER_ELEMENT,span===65535?2:4);
  assert.equal(s.heightAt(2,2),1);assert.equal(s.heightAt(10,10),3);
  assert(Number.isNaN(s.heightAt(40,10)));
  const hits=[];
  s.drapePolygon([[10,10,2],[11,10,4],[10,11,8]],(poly,y)=>hits.push(poly.map(([x,z,u])=>[y(x,z),u])));
  assert.deepEqual(hits,[[[3,2],[3,4],[3,8]]]);
}
console.log("PASS terrain order, empty cells, height, trail and wide references");
