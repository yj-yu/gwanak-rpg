// node tests/detail-sites.cjs
// The existing clearance and the three metre OSM duplicate test are different.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../real-details.js"),"utf8");
const a=src.indexOf("// 다른 모듈 소품 자리"),b=src.indexOf("// 길(보행로",a);
const duplicate=src.match(/if\(d\.dup&&(.+)\)\{skip\(ty,"중복"/)?.[1];
assert(a>0&&b>a&&duplicate);
const math=Object.create(Math);
let distances=0;
math.hypot=(...q)=>{distances++;return Math.hypot(...q);};
const bench=[[-16,0]],bins=[[16,0]],used=[];
for(let i=0;i<350;i++){
  bench.push([-800+i*4,-260+(i%29)*8]);
  bins.push([850-i*5,360-(i%37)*6]);
}
const test=Function("Math","A","ZoneAssets",
  "const window={ZoneAssets},inB=()=>true,bAt=()=>false,onRoad=()=>false,inPad=()=>false,PF=null,R=null,LMS=[];"+
  src.slice(a,b)+"return {use,free,dup:(ox,oz,dup)=>{const d={dup};return "+duplicate+";}};")(
  math,{spots:{bench,unknown:null}},{spots:{bin:{list:bins}}});
assert(test.free(-15,0,.5)); // Exactly touching
assert(!test.free(-15.001,0,.5));
assert(!test.free(15.99,0,.2));
assert(test.free(15.99,0,.2,{spotOk:true}));
assert(!test.dup(19,0,/bin/));
assert(test.dup(18.999,0,/bin|recy/));
assert(!test.dup(16,0,/bench/));
assert(test.dup(-16,0,/assets:bench/));
assert(test.dup(16,0,/zone:bin/));
assert(!test.free(393.6,402.2,.5,{spotOk:true}));
for(let i=0;i<260;i++){
  const t=[i*4-740,(i%7)*5+.1,i%4+.15];
  used.push(t);test.use(...t);
}
assert(test.free(-17,104,1));test.use(-33,104,16);used.push([-33,104,16]);
assert(!test.free(-17,104,1,{spotOk:true}));assert(test.free(-16,104,1));
const hit=(list,x,z,r,m)=>list.some(p=>Math.hypot(p[0]-x,p[1]-z)<r+(m??p[2]));
for(let i=0;i<640;i++){
  const x=(i*149%1661)-840,z=(i*193%659)-270,r=i%7*.53+.15,spotOk=i%6===0;
  const stop=hit(used,x,z,r)||(!spotOk&&(hit(bench,x,z,r,.5)||hit(bins,x,z,r,1.8)))||Math.hypot(x-393.6,z-402.2)<32+r;
  assert.equal(test.free(x,z,r,{spotOk}),!stop);
  assert.equal(test.dup(x,z,/bench/),hit(bench,x,z,3,0));
}
console.log("detail site distance checks",distances);
assert(distances<5000,"placement still scanned distant furniture");
