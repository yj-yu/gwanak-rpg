// node tests/forest-thin.cjs
// Keep species order, campus exceptions, ties and the stats used by forestshots.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../forest.js"),"utf8");
const start=src.indexOf("const mIdx="),end=src.indexOf("/* The lower stem",start);
assert(start>0&&end>start);
const W=80,H=60,n=W*H;
// Stop the separate add-on pass. Exercise just the tree selection here.
const M={W,H,X0:0,Z0:0,CS:4,X1:0,Z1:0,ms:7,dens:new Uint8Array(n),camp:new Uint8Array(n),road:new Uint8Array(n)};
const pts=Array.from({length:n},(_,i)=>[(i%W)*4,Math.floor(i/W)*4]);
for(let i=0;i<n;i++){
  M.dens[i]=i%13?128:127;M.camp[i]=i%29?127:128;M.road[i]=(i*37)&255;
}
function check(mobile,list){
  const w={M,MOBILE:mobile,GFXOFF:false,ST:{},API:{},buildMask(){},pairs:0};
  vm.runInNewContext(`const native=Array.prototype.sort;
    Array.prototype.sort=function(cmp){
      if(this.length&&Array.isArray(this[0])&&this[0].length===2)pairs+=this.length;
      return native.call(this,cmp);
    };`+src.slice(start,end),w);
  const park=list.filter(([x,z])=>w.API.densAt(x,z)<.5);
  const ranked=list.filter(([x,z])=>w.API.densAt(x,z)>=.5);
  const d=p=>w.API.roadAt(...p);
  ranked.sort((a,b)=>d(a)-d(b));
  const band=ranked.filter(p=>d(p)<=12).length;
  const kept=ranked.slice(0,Math.max(band,(mobile?920:1920)-park.length));
  const chosen=new Set([...park,...kept,...ranked.filter(p=>w.API.campAt(...p)>.5)]);
  const expected=list.filter(p=>chosen.has(p));
  const got=w.API.thin(list,{});
  assert.equal(got.length,expected.length);
  for(let j=0;j<expected.length;j++)assert.equal(got[j],expected[j]);
  assert.deepEqual({...w.ST.thin},{before:list.length,after:expected.length,campusAdded:0,park:park.length,
    forestKept:kept.length,roadBand:band,forestDropped:ranked.length-kept.length,
    roadMax:kept.length?d(kept.at(-1)):0,maskMs:7});
  assert.equal(w.pairs,0,"allocated and sorted distance pairs");
}
for(const mobile of [true,false]){
  check(mobile,[]);check(mobile,pts.slice(0,400));
  check(mobile,[[0,-4],...pts,[W*4,0],pts[1],pts[1]]);
}
for(const d of [0,12,13,255]){
  M.dens.fill(255);M.road.fill(d);check(true,pts);check(false,pts);
}
console.log("PASS forest road bands, order, boundary and repeated points");

// The add-on pass runs after selection. Use equal priorities to exercise
// scan order, and a fractional origin so the exact point coordinates count.
function additions(mobile,clumped){
  const step=mobile?9:6.5,cap=mobile?700:1400;
  const x0=-919.7,z0=-12.1;
  const grid={...M,X0:x0,Z0:z0,X1:x0+4*W,Z1:z0+4*H};
  for(let k=0;k<n;k++){
    grid.dens[k]=k%17?128:127;
    grid.camp[k]=k%23?128:127;
    grid.road[k]=k%13?4:3;
  }
  const h32=new Function(src.split("\n").find(s=>s.startsWith("function h32("))+";return h32;")();
  const hash=(x,z,r)=>clumped?h32(x,z,r)&0x3ffff:h32(x,z,r);
  const w={M:grid,MOBILE:mobile,GFXOFF:false,ST:{},API:{},buildMask(){},h32:hash,triples:0};
  vm.runInNewContext(`const sort=Array.prototype.sort;
    Array.prototype.sort=function(cmp){
      if(this.length&&Array.isArray(this[0])&&this[0].length===3)triples+=this.length;
      return sort.call(this,cmp);
    };`+src.slice(start,end),w);
  const list=[];
  for(let z=z0;z<grid.Z1;z+=step)for(let x=x0;x<grid.X1;x+=step){
    const h=hash(Math.round(x/step),Math.round(z/step),31);
    const X=x+((h&255)/256-.5)*step*.8,Z=z+(((h>>>8)&255)/256-.5)*step*.8;
    if(w.API.campAt(X,Z)>=.5&&w.API.densAt(X,Z)>=.5&&w.API.roadAt(X,Z)>=4)list.push([h>>>16,X,Z]);
  }
  const expected=list.sort((a,b)=>a[0]-b[0]).slice(0,cap).map(p=>p.slice(1));
  const actual=Array.from(w.API.thin([],{}),p=>Array.from(p));
  assert(expected.length>500);
  assert.equal(w.ST.thin.campusAdded,expected.length);
  assert.deepEqual(actual,expected);
  assert.equal(w.triples,0,"allocated a separate coordinate array for each candidate");
}
for(const mobile of [true,false])for(const clumped of [true,false])additions(mobile,clumped);
console.log("PASS campus planting caps, exact offsets and tied priorities");
