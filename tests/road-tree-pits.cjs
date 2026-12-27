// node tests/road-tree-pits.cjs
// A rejected tree must not leave its two soil quads in the road.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=code.indexOf("// Planted edge behind 220"),b=code.indexOf("// A paved face spanning",a);
const c=code.indexOf("for(const [x,z,scale] of [[323.0",b),d=code.indexOf("\n}",c);
assert(a>0&&b>a&&c>b&&d>c);
const late=code.indexOf("for(let i=TREES_.length-1;i>=0;i--){const t=TREES_[i],n=nearestSample",d);
const build=Function("TREES_","CRB","UP","nearestSample","gH",
  "return (function*(){const treePitHalf=.6;"+code.slice(a,b)+"\n"+code.slice(c,d)+(late<0?"":"\n"+code.slice(late,code.indexOf("\n",late)))+"})();");
const ground=(x,z)=>3+.12*x-.065*z;
const trees=[0,4.34,4.35,8,12].map(x=>({x,z:5,y:ground(x,5)+.2,ux:1,uz:0}));
const sampled=[],vertices=[],quads=[];
function nearest(x,z,max){
  assert.equal(max,14);sampled.push([x,z]);
  if(x===12)return null;
  return {d:z===5?x:x===229||x===327?1:7,a:{h:4}};
}
const curb={i:[],
  v(x,y,z){vertices.push([x,y,z]);return vertices.length-1;},
  quad(a,b,c,d){quads.push([a,b,c,d]);}
};
for(const _ of build(trees,curb,[0,1,0],nearest,ground)){}
assert.deepEqual(trees.map(t=>t.x),[4.35,8,12,237.3,245.5,254.4,223.7,240.9,248.4,251.1,323,334.5,337.7]);
assert.equal(sampled.length,5+8+4);
const pits=trees.slice(0,-3);
assert.equal(quads.length,2*pits.length);
for(let j=0;j<quads.length;j++){
  const p=trees[j>>1],q=quads[j];
  const mid=k=>q.reduce((s,i)=>s+vertices[i][k],0)/4;
  assert(Math.abs(mid(0)-p.x)<1e-8&&Math.abs(mid(2)-p.z)<1e-8);
  const lift=p.y-ground(p.x,p.z)+(j%2?.01:.006);
  for(const k of q){
    const [x,y,z]=vertices[k];
    assert(Math.abs(y-ground(x,z)-lift)<1e-8,"floating corner at "+x+","+z);
  }
}
console.log("PASS no orphan road tree pits, curb threshold and parking row",pits.length);
