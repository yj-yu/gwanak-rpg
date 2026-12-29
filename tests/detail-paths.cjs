// node tests/detail-paths.cjs
// Compare centres, edges, joined ways, ties and fallback yaw with a flat scan.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const s=fs.readFileSync(require.resolve("../real-details.js"),"utf8");
const i=s.indexOf("const PH=new Map();"),j=s.indexOf("/* ───── 도형",i);
assert(i>0&&j>i);
const build=Function("D","Math","rnd","return (function*(){"+s.slice(i,j)+
  "return {PH,nearestPath,facePath};})();");
function run(D,checks){
  let distances=0,random=0;
  const math=Object.create(Math);
  math.hypot=(x,z)=>{distances++;return Math.hypot(x,z);};
  const it=build(D,math,()=>{random++;return .375;});
  let v,n=0;
  while(!(v=it.next()).done)n++;
  assert.equal(n,D.r.length);
  const {PH,nearestPath,facePath}=v.value,points=[];
  for(const r of D.r){
    if(r.tu||!/footway|path|pedestrian|steps|service|residential|tertiary|secondary|primary|living|unclassified|track|cycleway/.test(r.t))continue;
    for(let i=1;i<r.p.length;i++){
      const [x,z]=r.p[i-1],dx=r.p[i][0]-x,dz=r.p[i][1]-z;
      const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/4));
      for(let k=0;k<=count;k++)points.push([x+dx*k/count,z+dz*k/count]);
    }
  }
  const cell=v=>Math.floor(v/20);
  points.sort((a,b)=>cell(a[0])-cell(b[0])||cell(a[1])-cell(b[1]));
  let possible=0;
  distances=0;
  for(const [x,z,limit] of checks){
    let out=null,d=limit;
    for(const [a,b] of points){
      if(Math.abs(cell(x)-cell(a))<=Math.ceil(limit/20)&&Math.abs(cell(z)-cell(b))<=Math.ceil(limit/20))possible+=limit===30?2:1;
      const h=Math.hypot(a-x,b-z);
      if(h<d&&h>.6){out=[a,b,h];d=h;}
    }
    assert.deepEqual(nearestPath(x,z,limit),out,[x,z,limit].join(","));
    if(limit===30){
      const before=random;
      assert.equal(facePath(x,z),out?Math.atan2(out[0]-x,out[1]-z):.375*6.283);
      assert.equal(random-before,Number(!out));
    }
  }
  assert.equal(facePath(3000,-3000,0),0);
  return {distances,possible,total:points.length,stored:[...PH.values()].reduce((n,row)=>n+row.length/2,0)};
}
run({r:[
  {t:"path",p:[[-4,0],[-4,0]]},{t:"steps",p:[[4,0],[4,0]]},
  {t:"footway",p:[[0,.6],[0,.6]]},{t:"cycleway",tu:1,p:[[0,1],[0,1]]},
  {t:"private",p:[[-.8,0],[.8,0]]},{t:"track",p:[[-22,19],[-20,20],[-17,21]]}
]},[[0,0,30],[0,0,4],[19.99,20,7],[-20,20,7],[-19.9,21,30],[0,0,0],[-31,29,20],[200,200,30]]);
const D=require("../campus.json");
const checks=D.b.filter((_,i)=>i%13===0).map((b,i)=>[...b.c.slice(0,2),i%2?7:30]);
const result=run(D,checks);
console.log("Building locations",checks.length,result);
assert(result.stored<result.total*.95,"avoid recording shared endpoints twice");
assert(result.distances<result.possible*.6,"skip samples outside the nearest candidate");
