// node tests/grove-aprons.cjs
// A supplemental apron is real pavement, even outside the vehicle mask.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
function grow(paved){
  const R={isParkingApron:(x,z)=>paved&&x>260&&z<887},out=[],P={broad:{add:m=>out.push(m.slice())}};
  const world=new Function("T","R","P",`
    const TH=new Map(),API={},SP=["oak"],TR={oak:[.6,false]},gy=()=>7,cnt=()=>{};
    const _m=new T.Matrix4(),_p=new T.Vector3(),_s=new T.Vector3(),_q=new T.Quaternion();
    ${part("const HC=", "let BH,")}
    ${part("function addTree(", "function bldDist(")}
    ${part("const SPOT=", "let KN=")}
    const Q={keep:1},TREE_OK={},window={},gen=0,share=()=>{},clear=()=>true;
    const poly=p=>p,box2=()=>[250,880,290,930],pip=()=>true,area=()=>7,edge=()=>8;
    function* run(rnd){
      const J={groves:[[[0],[1],100,100,30,[]]]},my=0;
      ${part("  for(const [sp,mix,h0,h1,g10,f] of J.groves","  yield* hedges((J.hedges")}
    }
    return {run,treeNear,API};
  `)(T,R,P);
  const numbers=[];
  for(const [x,z]of [[262.76,885.05],[263.9,885.1],[260,892],[287,925]]){
    numbers.push((x-250)/40,(z-880)/50);
    if(x!==263.9)numbers.push(.03,.52,.23,.75,.34);
  }
  let n=0;
  for(const _ of world.run(()=>numbers[n++])){}
  assert.equal(n,numbers.length);
  return {out,n,...world};
}
const before=grow(false),after=grow(true);
console.log("visible",before.out.length,after.out.length,"draws",before.n,after.n);
assert.equal(before.out.length,3);
assert.equal(after.out.length,2);
assert.equal(before.n,after.n);
assert.deepEqual(after.out,before.out.slice(1));
assert.equal(after.API.species(262.76,885.05),undefined);
assert(!after.treeNear(262.76,885.05,1.2));
assert(after.treeNear(260,892,1.2));
assert.equal(after.API.species(260,892),"oak");
