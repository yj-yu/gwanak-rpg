// node tests/road-overlap.cjs
// Use the full geometric bounds, even on the map border. Read up to the first hit.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=src.indexOf("const eachCell="),hit=src.indexOf("const changedCell=",a),b=src.indexOf(";",hit)+1;
const c=src.indexOf("overlaps(x0,z0,x1,z1){",b),d=src.indexOf("}};",c);
assert(a>0&&hit>a&&b>hit&&c>b&&d>c);
const make=Function("tiles","nx","nz","X0","Z0","cw","ch",
  src.slice(a,b)+"return {eachCell,"+src.slice(c,d)+"}};");
const nx=13,nz=9,x0=-33,z0=-32,cw=4.5,ch=8.25;
let reads=0;
const data=Array.from({length:nx*nz},(_,i)=>i%11?{changed:i%5===0}:i%2?true:null);
const shadow=new Proxy(data,{get(store,k){reads++;return store[k];}});
const cells=make(shadow,nx,nz,x0,z0,cw,ch);
let count=0,needed=0,total=0;
for(let y=-3;y<nz+3;y++)for(let x=-4;x<nx+5;x++)for(const w of [0,1,4,11]){
  const box=[x0+x*cw,z0+y*ch,x0+(x+w)*cw,z0+(y+w)*ch];
  const order=[],full=[];
  cells.eachCell(...box,(cell,i,j)=>{order.push(cell);assert.equal(cell,i+nx*j);});
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(x<=i&&i<=x+w&&y<=j&&j<=y+w)full.push(i+j*nx);
  assert.deepEqual(order,full);
  const first=full.findIndex(k=>data[k]?.changed);
  needed+=first<0?full.length:first+1;
  total+=full.length;
  assert.equal(cells.overlaps(...box),first>=0);
  count++;
}
assert(needed>0&&needed<total/2);
assert.equal(reads,needed,"overlap reads beyond first match");
console.log("PASS overlap windows",count,"tile reads",reads,"of",total);
