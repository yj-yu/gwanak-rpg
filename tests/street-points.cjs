// node tests/street-points.cjs
// Replay both kerbs of each crossing. A new row must see older rows but
// cannot reject its own raised dots when placing the two inner strips.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
const take=(a,b)=>{
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);return src.slice(i,j);
};
const near=take("const near=","const ST=API.stats");
const tactile=take("  function* tactile(){","  /* ── 노면에 맞추기");
const rows=[];
for(let n=0;n<200;n++){
  const x=n%20*16-160,z=Math.floor(n/20)*18-90;
  rows.push({x,z,width:3.6,dir:[1,0],banks:[[x,z-4],[x,z+4]]});
}
const out=[],stats=vm.runInNewContext(`
  let copies=0;const original=Array.prototype.slice;
  Array.prototype.slice=function(...args){copies+=this.length;return original.apply(this,args);};
  const window={},G={buildingAt:()=>false},R={isRoad:()=>false,isSidewalk:()=>true},shut=()=>false;
  function flush(id,x,z,yaw,rx,rz,kind,o){out.push({id,x,z,grp:o.grp});}
  ${near}
  ${tactile}
  for(const _ of tactile()){}
  copies;
`,{CW:rows.concat(rows),out});
assert.equal(out.length,rows.length*2*5);
for(let i=0;i<out.length;i+=5){
  const group=out.slice(i,i+5);
  assert.deepEqual(group.map(p=>p.id),Array(3).fill("tactile-dot4").concat(["tactile-line4","tactile-line4"]));
  assert(group.every(p=>p.grp&&p.grp===group[0].grp));
  assert.equal(group[1].x,rows[Math.floor(i/10)].x);
}
console.log("kerbs",rows.length*2,"tiles",out.length,"entries given to slice",stats);
assert.equal(stats,0,"do not duplicate every earlier row at each landing");

// Distances are strict. Check both signs of a cell boundary and prefixes
// including several later points in the same cell.
const grid=Function(near+"return streetPoints;")();
for(const size of [2,8,16]){
  const points=grid(size),ref=[];
  for(let i=0;i<64;i++){
    const p=[i%8*size-3*size-.5,Math.floor(i/8)*size-4*size];
    points.add(...p);ref.push(p);
  }
  assert.equal(points.length,ref.length);
  for(const [a,b] of ref)for(const x of [a,a+1,a+size*.55])
    for(const d of [.75,1,1.1,3,9,15])for(const end of [0,13,49,64]){
      const found=ref.some(([u,v],i)=>i<end&&(u-x)**2+(v-b)**2<d*d);
      assert.equal(points.near(x,b,d,end),found);
      if(end===64)assert.equal(points.near(x,b,d),found);
    }
}
