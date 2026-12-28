// node tests/road-grade-edges.cjs
// Compare every written height with filling each fine cell in isolation.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const i=src.indexOf("let ncell=0;PH=SW;"),j=src.indexOf("SMS.stats={",i);
assert(i>0&&j>i);
const heights=Function("GNX","GNZ","N","PCELL","SW","DL","gH0",`
  const X0=0,Z0=0,cwx=1,cwz=1,PNX=GNX*N+1;
  let PH;
  return (function*(){
    ${src.slice(i,j)}
    return ncell;
  })();
`);
function check(width,depth,n,mask){
  const nx=width*n+1,ny=depth*n+1,src=new Float32Array(nx*ny).fill(-1000);
  const expected=src.slice(),delta=src.map((_,i)=>Math.fround(.125*Math.sin(i)));
  const value=(x,z)=>12+x*.35+z*.017;
  let count=0,calls=0;
  for(let z=0;z<depth;z++)for(let x=0;x<width;x++){
    if(!mask[z*width+x])continue;
    count++;
    for(let b=z*n;b<=z*n+n;b++)for(let a=x*n;a<=x*n+n;a++){
      const k=b*nx+a;expected[k]=value(a,b)+delta[k];
    }
  }
  const cells=Uint32Array.from(mask);
  const gen=heights(width,depth,n,cells,src,delta,(x,z)=>{calls++;return value(x,z);});
  let ticks=0,r;
  while(!(r=gen.next()).done)ticks++;
  assert.equal(ticks,Math.ceil(count/64));assert.equal(r.value,count);
  assert.deepEqual(src,expected);
  assert.deepEqual(cells,Uint32Array.from(mask,(v,k)=>
    v?1+n*(Math.floor(k/width)*nx+k%width):0));
  if(count===width*depth)assert.equal(calls,src.length,"repeat sampling at a shared edge");
}
for(const n of [3,4]){
  const dims=[4,3];
  check(17,11,n,new Uint8Array(17*11).fill(1));
  for(let m=0;m<4096;m++)check(...dims,n,Uint8Array.from({length:12},(_,i)=>(m>>i)&1));
}
console.log("PASS 8,192 fine grid masks, row boundaries, empty cells and yield counts");
