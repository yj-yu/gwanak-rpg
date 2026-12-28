// node tests/recovery-sites.cjs
// The campus uses null for an empty footprint. Failed lookups must remain blocked.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
function part(src,a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);
}
const game=read("index.html");
const buildingAt=Function("window","bgrid","gkey","pip",`
 ${part(game,"function buildingAt(","let TREES=")}
 return buildingAt;
`)({},new Map([[2,[{bb:[1,0,3,4],p:[]}]]]),x=>x,()=>true);
assert.equal(buildingAt(1,2),null);
assert(buildingAt(2,2));
const T=src=>src.match(/^const T=\(f,d\).*$/m)[0];
function sites(G){
 const orbs=read("orbs.js"),vitals=read("vitals.js");
 const springs=Function("G",`
   ${T(orbs)}
   const L=k=>k,root={add(){}},mat=()=>null;
   const THREE={Sprite:class{constructor(){this.scale={setScalar(){}};}}};
   ${part(orbs,"let SPR=[]","/* 이벤트 감시")}
   buildSprings();
   return {list:SPR,ready:springReady,use:s=>Z.spr[s.id]=G.t};
 `)(G);
 const respawns=Function("G",`
   ${T(vitals)}
   ${part(vitals,"let SPOTS=null","function pickSpot(")}
   return buildSpots();
 `)(G);
 return {springs,respawns};
}
const labels=["약수정","파고다쉼터","정자"];
function scene(at){
 const poi=labels.map((n,i)=>({n,c:[i+1,2]}));
 return {D:{poi},STOPS:poi.map(p=>({name:p.n,c:p.c})),buildingAt:at,t:134};
}
const g=scene(buildingAt),{springs:s,respawns:r}=sites(g);
assert.deepEqual(s.list.map(v=>v.x),[1,3],"outdoor springs");
assert.deepEqual(r.map(v=>v.x),[1,3],"outdoor recovery sites");
assert.equal(sites(scene(()=>false)).respawns.length,3);
s.use(s.list[0]);assert(!s.ready(s.list[0])&&s.ready(s.list[1]));
g.t=180;assert(s.ready(s.list[0]),"next in-game hour");
for(const at of [undefined,()=>undefined,()=>NaN,()=>{throw Error("unavailable");},()=>({})]){
 const {springs,respawns}=sites(scene(at));
 assert.equal(springs.list.length,0);assert.equal(respawns.length,0);
}
console.log("PASS open ground, blocked and unavailable sites, spring cooldown");
