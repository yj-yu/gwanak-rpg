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

// Within an 8 m job adjacent pieces share endpoints. Do not reuse a stale
// height across a skipped piece, or carry it across jobs and camera returns.
for(const side of ["stones","outer"]){
  let samples=0,heights=0,offset=0;
  const world=create({vehH(x){heights++;return x*.125+offset;}},{},x=>x===3.5);
  const A={...line,at(x){samples++;return [x,.15,0];}};
  if(side==="stones")world.stones(A,"kerb-granite",0xcac6be,.22);
  else world.outer(A,true);
  const draw=[...world.cells.values()][0].jobs[0];
  for(offset=0;offset<2;offset++){
    samples=heights=0;
    const out=[];
    draw({put(id,x,y,z,o){out.push(x);assert.equal(z,0);
      const lift=side==="outer"?.017:id==="gutter-l"?.01:.004;
      assert(Math.abs(y-(offset+x*.125+lift))<1e-10);
      assert(Math.abs(o.size[0]-Math.hypot(1,.125))<1e-10);
      assert(o.q.every(Number.isFinite));
    }});
    assert.equal(out.length,side==="outer"?7:16);
    assert.equal(out.includes(3.5),side==="stones");
    assert.equal(samples,9,"interpolate each shared endpoint once");
    assert.equal(heights,9,"sample each shared road height once");
  }
}
console.log("PASS shared endpoints, gap and fresh heights on return");
