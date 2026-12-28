// node tests/dressing-probes.cjs
// Assert the order and the exact coordinates of every road sample, including
// early exits. Repeated placements should not repeat the direction math.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=code.indexOf("function bldDist("),b=code.indexOf("/* ───────── 2)",a);
const c=code.indexOf("const KP=[]"),d=code.indexOf("/* ───────── 5)",c);
assert(a>0&&b>a&&c>b&&d>c);
const positions=[],math=Object.create(Math);
let calls=0,stop=-1;
for(const k of ["sin","cos"])math[k]=v=>{calls++;return Math[k](v);};
const visit=(x,z)=>positions.push([x,z])===stop;
const {clear,treeSeen,nudge}=new Function("Math","visit",`
  const R={blocked:visit,isRoad:visit},window={Roads:R},API={},G={buildingAt:()=>false};
  const BH=new Map(),DH=BH,AH=BH,PH=BH,key=()=>0;
  ${code.slice(a,b)}
  ${code.slice(c,d)}
  return {clear,treeSeen,nudge};
`)(math,visit);
function probes(expected,check){
  for(stop=0;stop<=expected.length;stop++){
    positions.length=0;
    check();
    assert.deepEqual(positions,expected.slice(0,stop||expected.length));
  }
}
for(let j=0;j<7;j++){
  const x=j?-217.8+j*3:0,z=j?108.4-j/10:0;
  const point=(r,t)=>[x+Math.cos(t)*r,z+Math.sin(t)*r];
  for(const r of [0,.35,.5,1.5]){
    const s=[[x,z]];if(r)for(let k=0;k<8;k++)s.push(point(r,k*Math.PI/4));
    probes(s,()=>assert.equal(clear(x,z,{r}),!stop));
  }
  const trees=[[x,z]];
  for(let k=1;k<=4;k++)trees.push(point(.4,k*Math.PI/2));
  probes(trees,()=>assert.equal(treeSeen(x,z),!stop));
  for(const max of [0,.5,2,2.5]){
    const trial=[[x,z]];
    for(let r=.5;r<=max;r+=.5)for(let k=0;k<8;k++)trial.push(point(r,k*Math.PI/4+r));
    probes(trial,()=>assert.deepEqual(nudge(x,z,max,visit),stop?trial[stop-1]:null));
  }
}
console.log("directions",calls);
assert(calls<=98,"direction functions repeated for each placement");
