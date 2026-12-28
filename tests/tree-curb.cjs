// node tests/tree-curb.cjs
// Compare the actual ordered road probes at every early exit and the packed height.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../trees.js"),"utf8");
const math=Object.create(Math);
let turns=0;
for(const f of ["sin","cos"])math[f]=a=>{turns++;return Math[f](a);};
const scope={THREE:T};
const expose=`
  PARTS=[{i:0,h:8.5,w:3,low:1,wide:4}];BY=SP.map(()=>[[0],[0]]);
  sea="summer";seaT=SEASON.summer;API.active=true;grow(1);
  API.rows=ROWS;`;
new Function("window","document","location","navigator","Math",src.replace("API.rows=ROWS;",expose))(
  scope,{},{href:"https://local.invalid/",search:"?treeview=1"},{userAgent:""},math);
const trees=scope.Trees;
let hit=-1,sites=[],probes=0;
scope.Roads={isRoad(x,z){sites.push([x,z]);probes++;return sites.length-1===hit;}};
turns=0;
let count=0;
for(let i=0;i<72;i++){
  const x=i*4.3-144,z=i%3===0?0:i*-5.19+70;
  for(hit=-1;hit<16;hit++){
    sites=[];count++;
    trees.set("curb",[{x,y:1.4,z,h:8,w:6,sp:"ginkgo",yaw:Math.PI*i/9}]);
    assert.equal(sites.length,hit<0?16:hit+1);
    for(let j=0;j<sites.length;j++){
      const a=j*.3927,r=j&1?2.9:1.4;
      assert.deepEqual(sites[j],[x+Math.cos(a)*r,z+Math.sin(a)*r]);
    }
    const nearest=trees.near(x,z,.05);
    assert.equal(nearest.length,1);
    assert.equal(nearest[0].up,hit<0?0:2.9);
  }
}
console.log("tree placements",count,"road probes",probes,"angle evaluations",turns);
assert(turns<=count*2,"repeated curb and yaw trigonometry");
