// node tests/flowerbed-visits.cjs
// Adjacent islands can share a status byte across the end of a row.
"use strict";
const assert=require("node:assert/strict");
const {roadIslands}=require("../flowerbeds.js");
let bytes=0;
class Counted extends Uint8Array {
  constructor(n){super(n);bytes+=this.byteLength;}
}
const search=Function("Uint8Array","return "+roadIslands)(Counted);
for(const width of [128,129,130,131]){
  const height=217,grid=new Uint8Array(width*height).fill(3),expected=[];
  for(let y=1;y<height-2;y+=3)for(let x=1;x<width-2;x+=3){
    const i=y*width+x;
    const group=[i,i+width,i+width+1,i+1];
    for(const k of group)grid[k]=0;
    expected.push(group);
  }
  const saved=grid.slice();
  bytes=0;
  const values=Array.from(search(grid,width,height,true));
  assert.deepEqual(values.filter(Boolean),expected);
  assert.equal(values.length-expected.length,Math.floor((height-2)/4));
  assert.deepEqual(grid,saved);
  assert(bytes>0&&bytes<=Math.ceil(grid.length/4),bytes+" bytes for "+grid.length+" cells");
}
console.log("PASS flowerbed traversal order and packed search status");
