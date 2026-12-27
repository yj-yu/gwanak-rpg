// node tests/rail-assembly.cjs
// Near cells are disposable. Do not redirect the permanent batch if a job fails.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-rail.js"),"utf8");
function cut(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);
  return src.slice(i,j);
}
const create=Function("R","B","onWalk",`
 const ST={},window={},cnt=()=>{},hard=()=>false;
 ${cut("const gy=","/*")}
 ${cut("function lay(","// 밀기")}
 ${cut("const NC=32","/* ───────── 9)")}
 return {stones,outer,cells,lay};
`);
const base=[],near=[];
const line={x:0,z:0,len:8,at:x=>[x,.15,0]};
const game=create({vehH:()=>0},{put:id=>base.push(id)},()=>false);
game.stones(line,"kerb-granite",0xcac6be,.22);
const job=[...game.cells.values()][0].jobs[0];
let fail=true;
const batch={put(id){
  if(fail){fail=false;throw Error("failed cell");}
  near.push(id);
}};
assert.throws(()=>job(batch),/failed cell/);
game.lay("pipe-ss",[0,0,0],[1,1,1]);
assert.deepEqual(base,["pipe-ss"],"permanent rail entered a failed cell");
assert.deepEqual(near,[]);
job(batch);
assert.equal(near.length,16);
game.lay("bar-flat",[0,1,1],[1,1,1]);
assert.deepEqual(base,["pipe-ss","bar-flat"]);
console.log("PASS near batch recovery and permanent rails");
