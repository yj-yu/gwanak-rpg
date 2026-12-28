// node tests/nakseong-trees.cjs
// Surveyed median breaks and both landings from the 915 entrance to Nakseong-daero 15-gil.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const w={};
for(const f of ["survey-data.js","survey.js","road-survey.js"])
  new Function("window",fs.readFileSync(require.resolve("../"+f),"utf8"))(w);
const crossings=w.CampusRoadSurvey.crossings.filter(o=>[14049248415,14049248416].includes(o.node));
assert.equal(crossings.length,2);
function landing(x,z){
  return crossings.some(({p,dir})=>{
    const dx=x-p[0],dz=z-p[1],d=dx*dir[0]+dz*dir[1],u=dx*dir[1]-dz*dir[0];
    return Math.abs(d)<5.2&&Math.abs(u)<2.4;
  });
}
const rows=[];
for(const name of ["z16","z18"]){
  const f=require("../dressing/"+name+".json").seenTrees.ginkgo;
  let x=0,z=0;
  const list=[];
  for(let i=0;i<f.length;i+=3)list.push([(x+=f[i])/10,(z+=f[i+1])/10,f[i+2]/10]);
  const survey=require("../dressing/src/"+name+".json").trees
    .filter(a=>a[0]==="ginkgo"&&a[4]===1).map(a=>a.slice(1,4));
  for(const [x,z,h] of list){
    if(x<588||x>622||z< -729||z> -345)continue;
    assert(survey.some(([a,b,c])=>x===a&&z===b&&h===c),"generated tree not in source");
    rows.push([x,z]);
  }
}
assert(rows.length>90);
const T=require("../three.min.js"),src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);
}
const simulate=new Function("T","window","rows","nudge",`
  const API={},TH=new Map(),SP=["ginkgo"],TR={ginkgo:[.52,false]},R={},out=[];
  const _m=new T.Matrix4(),_p=new T.Vector3(),_s=new T.Vector3(),_q=new T.Quaternion();
  const cnt=()=>{},gy=()=>0,treeSeen=()=>true;
  const P={broad:{add:(m,x,z)=>out.push([x,z,m.slice()])}};
  ${part("const HC=","let BH,")}
  ${part("function addTree(","function bldDist(")}
  ${part("const SPOT=","let KN=")}
  let seed=0,x0=0,z0=0;
  const rnd=()=>++seed*.001;
  const ginkgo=rows.flatMap(([x,z])=>{
    const a=Math.round(x*10),b=Math.round(z*10),v=[a-x0,b-z0,70];x0=a;z0=b;return v;
  });
  const J={seenTrees:{ginkgo}};
  for(const _ of (function*(){
    ${part("  for(const [L,near,ok] of [[J.seenTrees","  share();yield;")}
  })()){}
  return {out,API,treeNear,seed};
`);
const same=(x,z)=>[x,z],control=simulate(T,{},rows,same),active=simulate(T,w,rows,same);
const open=([x,z])=>w.Survey.open(x,z);
const breaks=control.out.filter(open);
console.log("ginkgo",rows.length,"breaks",breaks.length,"planted",active.out.length);
assert(breaks.length>=4);
assert.equal(active.seed,control.seed);
assert.equal(active.out.length,control.out.length-breaks.length);
assert.deepEqual(active.out,control.out.filter(t=>!open(t)),"same scale and rotation outside breaks");
assert.deepEqual(active.out.filter(([x,z])=>landing(x,z)),[]);
for(const [x,z] of breaks){
  assert.equal(active.API.species(x,z),undefined);
  assert(!active.API.seen(x,z));assert(!active.treeNear(x,z,.1));
}
for(const [x,z] of [[603.4,-712.2],[619.4,-712.2],[603.6,-619],[598.3,-543]])
  assert(active.API.seen(x,z),"keep the planted rows");
// Both ends of an adjustment need to stay outside the gap.
const pair=[[611.6,-716],[610.4,-702.8]];
assert.deepEqual(simulate(T,w,pair,(x,z)=>z< -710?pair[1]:pair[0]).out,[]);
