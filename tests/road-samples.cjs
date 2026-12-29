// node tests/road-samples.cjs
// Evenly spaced samples, OSM vertices and an extra surveyed seam use the
// same record. The distance and frame calculations should only fill slots.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const begin=source.indexOf("const CH=[];"),end=source.indexOf("// 차도 래스터",begin);
const marker="if(S.length<2)continue;";
assert(begin>0&&end>begin&&source.slice(begin,end).includes(marker));
const probe=source.slice(begin,end).replace(marker,marker+
  "for(const p of S)initial.set(p,Object.keys(p));");
const build=Function("chains","initial","window","STEP","key",`
  const Survey=window.Survey;
  return (function*(){
    ${probe}
    return CH;
  })();`);
const a={i:22,h:4,major:true},b={i:297,h:5},initial=new Map();
const rows=[[[0,0,a],[8,0,a],[8,4,a]], [[-152,3,b],[-144,3,b]],[[9,8,a]]];
const it=build(rows,initial,{Survey:{ends:i=>i===22?[[2,0]]:[]}},4,(x,z)=>x+","+z);
for(const _ of rows)assert.equal(it.next().done,false);
const {value:ch,done}=it.next();
assert(done);assert.equal(ch.length,2);
const [road,flare]=ch;
assert.deepEqual(road.S.map(q=>[q.x,q.z,q.s,q.v]),[
  [0,0,0,true],[2,0,2,false],[4,0,4,false],[8,0,8,true],[8,4,12,true]
]);
assert.equal(road.len,12);assert(road.major);
assert.deepEqual(flare.S.map(q=>q.s),[0,4,8]);
assert.equal(flare.S[0].a.h,7.9);assert.equal(b.h,5);
assert.equal(road.S[0].a,a);
const bend=road.S[3];
assert(Math.abs(bend.tx-Math.SQRT1_2)<1e-12&&Math.abs(bend.tz-bend.tx)<1e-12);
assert(Math.abs(bend.nx+1)<1e-12&&Math.abs(bend.nz-1)<1e-12);
let grown=0;
for(const c of ch)for(const p of c.S){
  for(const key of ["s","tx","tz","nx","nz"])assert(Number.isFinite(p[key]));
  if(Object.keys(p).some(key=>!initial.get(p).includes(key)))grown++;
}
console.log("road records expanded",grown,"/",initial.size);
assert.equal(grown,0,"permanent road samples grew after insertion");
