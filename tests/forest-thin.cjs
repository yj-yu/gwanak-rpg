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
