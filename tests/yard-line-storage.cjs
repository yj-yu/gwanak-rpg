// node tests/yard-line-storage.cjs
// Check short rows without relying on a particular VM's array capacity.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const source=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const from=source.indexOf("class Lines"),to=source.indexOf("const WALL=",from);
assert(from>=0&&to>from);
const key=(i,j)=>i*8192+j;
let empty=0;
class Audit extends Map{
  set(k,row){
    if(!row.length)empty++;
    return super.set(k,row);
  }
}
const Lines=Function("Map","key",`
  const {floor,max,min,hypot,abs}=Math;
  ${source.slice(from,to)}
  return Lines;
`)(Audit,key);
const map=new Lines(8);
map.add([-15,1],[15,1],2,"wall");
assert.equal(map.m.size,4);
assert.equal(empty,0,"a single segment should not grow a row from an empty array");
const left=map.m.get(key(-1,0)),wall=left[0];
assert.equal(map.m.get(key(1,0))[0],wall);
assert.equal(new Set(map.m.values()).size,1,"same lone segment was stored more than once");
map.add([-6,3],[-4,3],1,"path");
assert.equal(left.length,1,"the second occupant should not grow the singleton");
assert.deepEqual(map.m.get(key(-1,0)).map(v=>v.o),["wall","path"]);
assert.deepEqual(map.m.get(key(1,0)),[wall]);
for(let i=0;i<5;i++){
  const prev=map.m.get(key(-1,0));
  map.add([-7,4+i/2],[-2,4+i/2],1,i);
  if(i<2)assert.equal(prev.length,2+i,"growing a short row in place");
}
assert.deepEqual(map.m.get(key(1,0)),[wall],"a neighbour must keep its own membership");
map.add([9,2],[14,2],1,"right");
assert.deepEqual(map.m.get(key(1,0)).map(q=>q.o),["wall","right"]);
assert.deepEqual(map.m.get(key(0,0)),[wall]);
assert.deepEqual(map.m.get(key(-1,0)).map(v=>v.o),["wall","path",0,1,2,3,4]);
assert.equal(map.near(-5,2,2).o,"wall","first hit wins ties");
assert.equal(map.near(-5,6,1).o,4);
assert.equal(map.near(14,6,1),null);
console.log("PASS yard line rows, multiple occupants, insertion order and adjacent cells");
